"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { roomNameLimits } from "@workspace/games-convex-backend/convex/lib/roomApp";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { useMutation } from "convex/react";
import React from "react";
import { toast } from "sonner";

import { useJoinRoom } from "../hooks/use-join-room";
import { useRoomConfig } from "../lib/room-config";
import { useUserStore } from "../lib/store/user.store";
import { createRoomSchema } from "../lib/validators";
import { useRoomCreation } from "./room-creation-provider";

export function JoinRoomForm() {
  const { app, basePath } = useRoomConfig();
  const roomNameLimit = roomNameLimits[app];
  const showRoomNameHint = app === "poker" || app === "santa";
  const fallbackRoomNameSchema = createRoomSchema.shape.roomName.max(
    roomNameLimit,
    `Room name must be ${roomNameLimit} characters or fewer.`,
  );
  const { userToken } = useUserStore();
  const { joinRoom, isJoining } = useJoinRoom();
  const createRoomMutation = useMutation(api.rooms.createRoom);
  const creation = useRoomCreation();
  const submitting = React.useRef(false);

  const roomCodeId = React.useId();
  const roomHintId = `${roomCodeId}-hint`;
  const roomErrorId = `${roomCodeId}-error`;
  const [roomCode, setRoomCode] = React.useState("");
  const [roomNotFound, setRoomNotFound] = React.useState(false);
  const roomDescription = [
    showRoomNameHint ? roomHintId : null,
    roomNotFound ? roomErrorId : null,
  ]
    .filter(Boolean)
    .join(" ");
  const isBusy = isJoining || creation?.isCreating || creation?.isOpening;
  const submitDisabled = !userToken || isBusy || !roomCode.trim();

  const handleRoomCodeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    if (value && value.length > roomNameLimit) {
      return;
    }
    setRoomCode(value);
    setRoomNotFound(false);
  };

  const handleCreateRoom = async (userToken: string) => {
    const parsedName = fallbackRoomNameSchema.safeParse(roomCode);
    if (!parsedName.success) {
      toast.error(
        parsedName.error.issues[0]?.message ?? "Enter a valid room name.",
      );
      return;
    }

    if (!creation?.beginCreation()) return;
    try {
      const result = await createRoomMutation({
        app,
        roomName: parsedName.data,
        userToken,
      });

      if (result.success) {
        creation.openCreatedRoom(`/${basePath}/${result.roomCode}`);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error("Failed to create room. Please try again.");
      console.error(error);
    } finally {
      creation.finishCreation();
    }
  };

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      !userToken ||
      submitDisabled ||
      submitting.current ||
      creation?.isBlocked()
    )
      return;

    submitting.current = true;
    try {
      if (roomNotFound) {
        await handleCreateRoom(userToken);
        return;
      }

      const result = await joinRoom(roomCode);
      setRoomNotFound(result === "not-found");
    } finally {
      submitting.current = false;
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-2">
      <Label
        style={{ animationDelay: "0ms" }}
        className="font-semibold text-primary animate-in slide-in-from-left-8 duration-500 ease-out fill-mode-backwards"
        htmlFor={roomCodeId}
      >{`Room Code`}</Label>
      <Input
        id={roomCodeId}
        name="roomCode"
        placeholder="Enter room code"
        value={roomCode}
        onChange={handleRoomCodeChange}
        readOnly={Boolean(isBusy)}
        aria-invalid={roomNotFound || undefined}
        aria-describedby={roomDescription || undefined}
        maxLength={roomNameLimit}
        style={{ animationDelay: "100ms" }}
        className="animate-in slide-in-from-left-8 duration-500 ease-out fill-mode-backwards"
      />
      {showRoomNameHint && (
        <p id={roomHintId} className="text-sm text-muted-foreground">
          If no room matches, this becomes the new room name (up to{" "}
          {roomNameLimit} characters).
        </p>
      )}
      <Button
        type="submit"
        disabled={Boolean(submitDisabled)}
        className="w-full cursor-pointer animate-in slide-in-from-left-8 duration-500 ease-out fill-mode-backwards"
        style={{ animationDelay: "200ms" }}
      >
        {creation?.isOpening
          ? "Opening…"
          : creation?.isCreating
            ? "Creating..."
            : isJoining
              ? "Joining..."
              : roomNotFound
                ? "Create room"
                : "Join"}
      </Button>
      {roomNotFound && (
        <p id={roomErrorId} role="alert" className="text-sm text-destructive">
          <span className="block font-medium">Room not found.</span>
          <span className="block">Check the code or create a room.</span>
        </p>
      )}
    </form>
  );
}
