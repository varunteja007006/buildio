"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import {
  drawHousieNumber,
  validateHousieNumbers,
} from "@workspace/games-convex-backend/convex/lib/housieDraw";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "housie-number-generator-draw";
const hostKey = (code: string) => `housie-host:${code}`;

export function useHousieGame() {
  const [localNumbers, setLocalNumbers] = useState<number[]>([]);
  const [code, setCode] = useState<string | null>(null);
  const [hostToken, setHostToken] = useState<string>();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  const locked = useRef(false);
  const credentials = useRef<{ code: string; hostToken: string } | null>(null);
  const createRoom = useMutation(api.housie.createRoom);
  const drawRoom = useMutation(api.housie.draw);
  const resetRoom = useMutation(api.housie.reset);
  const autopilotRoom = useMutation(api.housie.setAutopilot);
  const room = useQuery(
    api.housie.getRoom,
    code ? { code, hostToken } : "skip",
  );

  useEffect(() => {
    const url = new URL(window.location.href);
    const roomCode = url.searchParams.get("room");
    if (roomCode) {
      setCode(roomCode);
      setShareUrl(url.href);
      try {
        const token = window.localStorage.getItem(hostKey(roomCode));
        if (token) {
          setHostToken(token);
          credentials.current = { code: roomCode, hostToken: token };
        }
      } catch {
        /* Live viewing still works without storage. */
      }
    } else {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed: unknown = JSON.parse(saved);
          if (
            !parsed ||
            typeof parsed !== "object" ||
            !("numbers" in parsed) ||
            !Array.isArray(parsed.numbers)
          ) {
            throw new Error("Invalid saved draw");
          }
          validateHousieNumbers(parsed.numbers);
          setLocalNumbers(parsed.numbers);
        }
      } catch {
        /* Ignore invalid or unavailable saved draws. */
      }
    }
    setReady(true);
  }, []);

  async function run(action: () => Promise<void> | void) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  function saveLocal(numbers: number[]) {
    setLocalNumbers(numbers);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ numbers }));
    } catch {
      /* Keep local drawing usable in memory. */
    }
  }

  async function ensureRoom() {
    if (code) {
      if (!credentials.current)
        throw new Error("Only the host can control this room");
      return credentials.current;
    }
    // Save the host key before creating the room so a reload never loses controls.
    const keys = credentials.current ?? {
      code: crypto.randomUUID(),
      hostToken: crypto.randomUUID(),
    };
    window.localStorage.setItem(hostKey(keys.code), keys.hostToken);
    credentials.current = keys;
    await createRoom({ ...keys, numbers: localNumbers });
    const url = new URL(window.location.href);
    url.searchParams.set("room", keys.code);
    window.history.replaceState(null, "", url);
    setHostToken(keys.hostToken);
    setCode(keys.code);
    setShareUrl(url.href);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* Room is already saved. */
    }
    return keys;
  }

  const numbers = code ? (room?.numbers ?? []) : localNumbers;
  const loading = !ready || (code !== null && room === undefined);
  const isHost = code ? room?.isHost === true : true;

  return {
    numbers,
    loading,
    busy,
    error,
    shareUrl,
    shareStatus,
    isHost,
    isShared: code !== null,
    missingRoom: code !== null && room === null,
    autopilot: room?.autopilot ?? null,
    draw: () =>
      run(async () => {
        if (code) {
          if (!credentials.current) throw new Error("Only the host can draw");
          await drawRoom(credentials.current);
        } else saveLocal(drawHousieNumber(localNumbers));
      }),
    reset: () =>
      run(async () => {
        if (code) {
          if (!credentials.current) throw new Error("Only the host can reset");
          await resetRoom(credentials.current);
        } else saveLocal([]);
      }),
    setAutopilot: (intervalSeconds: number | null) =>
      run(async () => {
        const keys = await ensureRoom();
        await autopilotRoom({ ...keys, intervalSeconds });
      }),
    share: () =>
      run(async () => {
        let url = shareUrl;
        if (!code) {
          const keys = await ensureRoom();
          const target = new URL(window.location.href);
          target.searchParams.set("room", keys.code);
          url = target.href;
        }
        try {
          await navigator.clipboard.writeText(url);
          setShareStatus("Room link copied. Send it to your players.");
        } catch {
          setShareStatus(
            "Your room is ready. Copy the link below to share it.",
          );
        }
      }),
  };
}
