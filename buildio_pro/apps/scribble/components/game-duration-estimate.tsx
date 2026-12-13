"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useEffect, useState } from "react";

import { estimateGameMinutes } from "@/lib/game-duration.mjs";

export function GameDurationEstimate({
  roomCode,
  userToken,
  rounds,
  timer,
}: {
  roomCode: string;
  userToken: string;
  rounds: number;
  timer: number;
}) {
  const state = useQuery(
    api.scribbleMatch.getState,
    userToken ? { roomCode, userToken } : "skip",
  );
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);
  const players = state?.members.filter(
    (member) => member.seenAt > now - 45_000,
  ).length;
  const minutes = estimateGameMinutes(players ?? 0, rounds, timer);
  return (
    <p className="text-sm text-muted-foreground" role="status">
      {!state
        ? "Loading duration estimate…"
        : minutes === null
          ? "At least two online players and valid settings are needed to estimate duration."
          : `Estimated duration: up to about ${minutes} minutes for ${players} online players, including answer reveals. Correct guesses can end turns early.`}
    </p>
  );
}
