"use client";
import { useJoinRoom } from "@workspace/game-ui/hooks/use-join-room";
import { useRoomConfig } from "@workspace/game-ui/lib/room-config";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useParams, useRouter } from "next/navigation";
import React from "react";
import { toast } from "sonner";

import { BoardFrame } from "./board-frame";
import { Participants } from "./participants";
import { RoundControls } from "./round-controls";
import { VotingPanel } from "./voting-panel";
// import { usePokerSounds } from "./use-poker-sounds";

export function PokerBoard() {
  const params = useParams();
  const roomCode = (params?.roomCode as string) ?? "";

  const { userToken, user } = useUserStore();
  const { basePath } = useRoomConfig();
  const router = useRouter();
  const { joinRoom } = useJoinRoom();
  const [pending, setPending] = React.useState(false);
  const actionLock = React.useRef(false);
  const [cooldownRemainingMs, setCooldownRemainingMs] = React.useState(0);
  const startedStory = useQuery(api.stories.getStartedStory, {
    userToken,
    roomCode,
  });
  const storyId = startedStory?.success
    ? (startedStory.story?._id ?? null)
    : null;
  const roomDetails = useQuery(
    api.rooms.getRoomDetails,
    userToken && roomCode ? { app: "poker", userToken, roomCode } : "skip",
  );
  const room = roomDetails?.room;
  const isHost = user?.success === true && user.id === room?.ownerId;

  // getRoomDetails resolves with the dedicated "Room not found" failure when
  // the room is gone (e.g. deleted by its host elsewhere); auth and membership
  // failures return different messages. Leave the dead board for the rooms
  // list instead of waiting on queries that can never succeed.
  React.useEffect(() => {
    if (
      roomDetails !== undefined &&
      !roomDetails.success &&
      roomDetails.message === "Room not found"
    ) {
      router.replace(`/${basePath}`);
    }
  }, [roomDetails, router, basePath]);

  const prevStartedStoryRef = React.useRef<typeof startedStory>(undefined);
  const initializedStoryRef = React.useRef(false);
  const createMutation = useMutation(api.stories.createStory);
  const completeMutation = useMutation(api.stories.completeStory);

  React.useEffect(() => {
    if (startedStory !== undefined) {
      if (initializedStoryRef.current) {
        const prevActive =
          prevStartedStoryRef.current?.success &&
          !!prevStartedStoryRef.current?.story;
        const currentActive = startedStory.success && !!startedStory.story;
        if (prevActive !== currentActive) {
          if (currentActive) {
            toast.success("Game started!");
          } else {
            toast.success("Game completed!");
            // playDrumroll();
          }
        }
      } else initializedStoryRef.current = true;
      prevStartedStoryRef.current = startedStory;
    }
  }, [startedStory]);

  React.useEffect(() => {
    const endsAt = startedStory?.cooldownEndsAt ?? 0;
    if (!endsAt) {
      setCooldownRemainingMs(0);
      return;
    }
    // Measure the room's cooldown against the server clock, so a skewed local
    // clock cannot re-enable "Start" early or leave it disabled too long.
    const clockOffset = (startedStory?.serverNow ?? Date.now()) - Date.now();
    const tick = () => {
      const remaining = Math.max(0, endsAt - (Date.now() + clockOffset));
      setCooldownRemainingMs(remaining);
      return remaining;
    };
    if (tick() <= 0) return;
    const id = window.setInterval(() => {
      if (tick() <= 0) window.clearInterval(id);
    }, 250);
    return () => window.clearInterval(id);
  }, [startedStory]);

  React.useEffect(() => {
    if (roomCode) {
      joinRoom(roomCode);
    }
  }, [roomCode, joinRoom]);

  const handleAction = async (action: "start" | "reveal") => {
    if (!userToken || !room || startedStory === undefined || actionLock.current)
      return;
    const active = startedStory.success && !!startedStory.story;
    if (action === "start" && (active || cooldownRemainingMs > 0)) return;
    if (action === "reveal" && (!active || !isHost)) return;
    actionLock.current = true;
    setPending(true);
    try {
      // sounds.unlock();

      if (startedStory?.success && startedStory.story) {
        if (!isHost) return;
        // Stop the story, then start the room's cooldown right away so the
        // button can't be clicked again before the server round-trip lands.
        const result = await completeMutation({
          storyId: startedStory.story._id,
          userToken,
        });
        if (!result.success) {
          toast.error(result.message);
          return;
        }
        setCooldownRemainingMs(10_000);
      } else {
        // Start a new story
        const result = await createMutation({
          roomCode: roomCode as string,
          userToken,
        });
        if (!result.success) {
          toast.error(result.message);
        }
      }
    } catch {
      toast.error("Could not update the round. Please try again.");
    } finally {
      actionLock.current = false;
      setPending(false);
    }
  };

  const cooldownSeconds = Math.ceil(cooldownRemainingMs / 1000);

  const hasActiveStory =
    startedStory !== undefined && startedStory.success && !!startedStory.story;
  const isDisabled = !userToken || !room || startedStory === undefined;

  if (user?.success !== true) {
    return null;
  }

  return (
    <BoardFrame
      roomName={room?.room_name}
      isHost={isHost}
      participants={<Participants storyId={storyId} ownerId={room?.ownerId} />}
    >
      <VotingPanel
        storyId={storyId}
        active={hasActiveStory}
        loading={startedStory === undefined}
        controls={
          <RoundControls
            active={hasActiveStory}
            disabled={isDisabled}
            isHost={isHost}
            cooldown={cooldownSeconds}
            pending={pending}
            onStart={() => void handleAction("start")}
            onReveal={() => void handleAction("reveal")}
          />
        }
      />
    </BoardFrame>
  );
}
