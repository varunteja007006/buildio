"use client";

import { ShareBtn } from "@workspace/game-ui/components/atoms/share-btn";
import { useUserStore } from "@workspace/game-ui/lib/store/user.store";
import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { Button } from "@workspace/ui/components/button";
import { useMutation } from "convex/react";
import { Play, Settings2 } from "lucide-react";
import { useState } from "react";

import { GameSettingsDialog } from "@/components/game-settings-dialog";
import { getGameError } from "@/lib/game-error";

export type StartGameProps = {
  roomCode: string;
  isHost: boolean;
  hostName: string;
  onlineCount: number;
  previousMatchId: Id<"scribble_room_matches"> | null;
};

export function StartGameAction({
  roomCode,
  isHost,
  hostName,
  onlineCount,
  previousMatchId,
}: StartGameProps) {
  const { userToken } = useUserStore();
  const start = useMutation(api.scribbleMatch.start);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  if (!isHost) {
    return (
      <div className="w-full space-y-2 lg:w-fit">
        <p className="text-sm text-muted-foreground" role="status">
          Waiting for{" "}
          <strong className="font-semibold text-foreground">{hostName}</strong>{" "}
          to {previousMatchId ? "start the next game" : "start"}.
        </p>
        <ShareBtn
          className="min-h-11 w-full lg:w-auto"
          aria-label="Invite players by sharing the room link"
        >
          Invite friends
        </ShareBtn>
      </div>
    );
  }

  async function handleStart() {
    if (pending || onlineCount < 2) return;
    setPending(true);
    setError("");
    try {
      await start({ roomCode, userToken, previousMatchId });
    } catch (cause) {
      setError(getGameError(cause, "Could not start the game. Try again."));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="w-full space-y-2 lg:w-fit">
      <div className="grid grid-cols-2 gap-2 lg:flex">
        <GameSettingsDialog roomCode={roomCode}>
          <Button variant="outline" className="min-h-11 px-3">
            <Settings2 aria-hidden />
            Game settings
          </Button>
        </GameSettingsDialog>
        <Button
          className="min-h-11 bg-purple-700 text-white hover:bg-purple-800 dark:bg-purple-300 dark:text-zinc-950 dark:hover:bg-purple-200"
          disabled={pending || onlineCount < 2}
          onClick={() => void handleStart()}
        >
          <Play aria-hidden />
          {pending
            ? "Starting…"
            : previousMatchId
              ? "Play again"
              : "Start game"}
        </Button>
      </div>
      {onlineCount < 2 && (
        <div className="space-y-2">
          <ShareBtn
            className="min-h-11 w-full lg:w-auto"
            aria-label="Invite players by sharing the room link"
          >
            Invite friends
          </ShareBtn>
          <p className="text-xs text-muted-foreground">
            Waiting for a second player.
          </p>
        </div>
      )}
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
