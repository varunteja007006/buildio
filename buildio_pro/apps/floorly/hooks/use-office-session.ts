"use client";

import { api } from "@workspace/floorly-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/floorly-convex-backend/convex/_generated/dataModel";
import { useAction, useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";

import { SPAWN, getZone } from "@/lib/office-map";
import type { Colleague, Position } from "@/lib/types";

export function useOfficeSession(officeId: Id<"offices">) {
  const state = useQuery(api.offices.state, { officeId });
  const messages = useQuery(api.chat.list, { officeId });
  const enter = useMutation(api.presence.enter);
  const heartbeat = useMutation(api.presence.heartbeat);
  const leave = useMutation(api.presence.leave);
  const move = useMutation(api.presence.move);
  const send = useMutation(api.chat.send);
  const token = useAction(api.voice.token);
  const sessionRef = useRef<string | null>(null);
  const [position, setPosition] = useState<Position>(SPAWN);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const pending = useRef<Position | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const moving = useRef(false);
  const lastMoveAt = useRef(0);
  const active = useRef(false);

  useEffect(() => {
    let disposed = false;
    // Each effect lifetime owns a different session, including Strict Mode's replay.
    const sessionId = crypto.randomUUID();
    sessionRef.current = sessionId;
    const args = { officeId, sessionId };
    void enter(args)
      .then(() => {
        if (disposed) {
          void leave(args).catch(() => {});
          return;
        }
        active.current = true;
        setReady(true);
      })
      .catch(() => {
        if (!disposed)
          setError(
            "Couldn't enter the office. Return to the lobby and try again.",
          );
      });
    const interval = setInterval(() => {
      if (active.current)
        void heartbeat(args).catch(() =>
          setError("Connection interrupted. Return to the lobby to reconnect."),
        );
    }, 15_000);
    const pageHide = () => {
      active.current = false;
      void leave(args).catch(() => {});
      setError("Your office session ended. Return to the lobby to reconnect.");
    };
    window.addEventListener("pagehide", pageHide);
    return () => {
      disposed = true;
      active.current = false;
      clearInterval(interval);
      if (timer.current) clearTimeout(timer.current);
      pending.current = null;
      window.removeEventListener("pagehide", pageHide);
      void leave(args).catch(() => {});
    };
  }, [officeId, enter, leave, heartbeat]);

  async function flush() {
    if (moving.current || !active.current || !pending.current) return;
    const delay = 210 - (Date.now() - lastMoveAt.current);
    if (delay > 0) {
      timer.current = setTimeout(() => void flush(), delay);
      return;
    }
    const next = pending.current;
    pending.current = null;
    moving.current = true;
    lastMoveAt.current = Date.now();
    try {
      await move({ officeId, sessionId: sessionRef.current!, ...next });
    } catch {
      if (active.current)
        setError(
          "Your position couldn't sync. Return to the lobby to reconnect.",
        );
    } finally {
      moving.current = false;
      // Wait after acknowledgment too, so latency changes cannot bunch server writes.
      lastMoveAt.current = Date.now();
      if (active.current && pending.current)
        timer.current = setTimeout(() => void flush(), 210);
    }
  }

  function onMove(next: Position) {
    setPosition(next);
    pending.current = next;
    if (timer.current) clearTimeout(timer.current);
    void flush();
  }

  const serverSelf = state?.colleagues.find((person) => person.isSelf);
  const self: Colleague | null = serverSelf
    ? { ...serverSelf, ...position, zone: getZone(position) }
    : null;
  return {
    state,
    self,
    ready,
    error,
    messages: messages ?? [],
    onMove,
    send: async (text: string) => {
      await send({ officeId, text });
    },
    getVoiceToken: () => token({ officeId }),
  };
}
