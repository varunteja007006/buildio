"use client";

import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { GameRoom } from "@/components/game-room";
import { RoomEntryStatus } from "@/components/room-entry-status";
import { getGameError } from "@/lib/game-error";

type EntryState =
  { status: "joining" | "joined" } | { status: "failed"; message: string };

export default function RoomPage() {
  const { user, userToken } = useUserStore();
  const { roomCode } = useParams<{ roomCode: string }>();

  if (user === undefined) {
    return <RoomEntryStatus message="Checking your profile…" />;
  }

  if (!user?.success) {
    return (
      <RoomEntryStatus
        message="Your profile is unavailable. Return home to set up your profile again."
        exitHref="/"
      />
    );
  }

  return (
    <RoomSession
      key={JSON.stringify([userToken, roomCode])}
      roomCode={roomCode}
      userToken={userToken}
    />
  );
}

function RoomSession({
  roomCode,
  userToken,
}: {
  roomCode: string;
  userToken: string;
}) {
  const enter = useMutation(api.scribbleRooms.enter);
  const [entry, setEntry] = useState<EntryState>({ status: "joining" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void enter({ roomCode, userToken }).then(
      () => {
        if (active) setEntry({ status: "joined" });
      },
      (cause) => {
        if (active) {
          setEntry({
            status: "failed",
            message: getGameError(cause, "Could not join the room. Try again."),
          });
        }
      },
    );
    return () => {
      active = false;
    };
  }, [enter, roomCode, userToken, attempt]);

  function retry() {
    setEntry({ status: "joining" });
    setAttempt((count) => count + 1);
  }

  if (entry.status === "failed") {
    return (
      <RoomEntryStatus
        message={entry.message}
        exitHref="/rooms"
        onRetry={retry}
      />
    );
  }
  if (entry.status === "joining") {
    return <RoomEntryStatus message="Joining the room…" exitHref="/rooms" />;
  }

  return <GameRoom roomCode={roomCode} userToken={userToken} />;
}
