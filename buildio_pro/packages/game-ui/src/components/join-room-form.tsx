"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { SANTA_ROOM_NAME_LIMIT } from "@workspace/games-convex-backend/convex/lib/santaLimits";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import React from "react";
import { toast } from "sonner";

import { useJoinRoom } from "../hooks/use-join-room";
import { useRoomConfig } from "../lib/room-config";
import { useUserStore } from "../lib/store/user.store";
import { createRoomSchema } from "../lib/validators";

export function JoinRoomForm() {
  const { app, basePath } = useRoomConfig();
  const roomNameLimit = app === "santa" ? SANTA_ROOM_NAME_LIMIT : 100;
  const fallbackRoomNameSchema = createRoomSchema.shape.roomName.max(
    roomNameLimit,
    `Room name must be ${roomNameLimit} characters or fewer.`,
  );
  const { userToken } = useUserStore();
  const { joinRoom, isJoining } = useJoinRoom();
  const createRoomMutation = useMutation(api.rooms.createRoom);
  const router = useRouter();

  const roomCodeId = React.useId();
  const roomErrorId = `${roomCodeId}-error`;
  const [roomCode, setRoomCode] = React.useState("");
  const [roomNotFound, setRoomNotFound] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const isBusy = isJoining || creating;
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

    setCreating(true);
    try {
      const result = await createRoomMutation({
        app,
        roomName: parsedName.data,
        userToken,
      });

      if (result.success) {
        toast.success(result.message);
        router.push(`/${basePath}/${result.roomCode}`);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error("Failed to create room. Please try again.");
      console.error(error);
    } finally {
      setCreating(false);
    }
  };

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitDisabled) return;

    if (roomNotFound) {
      await handleCreateRoom(userToken);
      return;
    }

    const result = await joinRoom(roomCode);
    setRoomNotFound(result === "not-found");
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
        disabled={isBusy}
        aria-invalid={roomNotFound || undefined}
        aria-describedby={roomNotFound ? roomErrorId : undefined}
        maxLength={roomNameLimit}
        style={{ animationDelay: "100ms" }}
        className="animate-in slide-in-from-left-8 duration-500 ease-out fill-mode-backwards"
      />
      {app === "santa" && (
        <p className="text-sm text-muted-foreground">
          If no room matches, this becomes the new room name (up to{" "}
          {SANTA_ROOM_NAME_LIMIT} characters).
        </p>
      )}
      <Button
        type="submit"
        disabled={submitDisabled}
        className="w-full cursor-pointer animate-in slide-in-from-left-8 duration-500 ease-out fill-mode-backwards"
        style={{ animationDelay: "200ms" }}
      >
        {creating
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
