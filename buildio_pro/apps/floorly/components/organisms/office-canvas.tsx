"use client";

import type Phaser from "phaser";
import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";

import type { Direction, OfficeGameBridge } from "@/lib/game/types";
import type { Colleague, Position } from "@/lib/types";

type OfficeCanvasProps = {
  colleagues: Colleague[];
  self: Colleague;
  onMove: (position: Position) => void;
  disabled?: boolean;
  demo?: boolean;
};

const KEY_DIRECTION: Record<string, Direction> = {
  ArrowUp: "up",
  w: "up",
  W: "up",
  ArrowDown: "down",
  s: "down",
  S: "down",
  ArrowLeft: "left",
  a: "left",
  A: "left",
  ArrowRight: "right",
  d: "right",
  D: "right",
};
const CONTROLS: {
  direction: Direction;
  symbol: string;
  label: string;
  className: string;
}[] = [
  { direction: "up", symbol: "↑", label: "Move up", className: "col-start-2" },
  {
    direction: "left",
    symbol: "←",
    label: "Move left",
    className: "col-start-1 row-start-2",
  },
  {
    direction: "down",
    symbol: "↓",
    label: "Move down",
    className: "col-start-2 row-start-2",
  },
  {
    direction: "right",
    symbol: "→",
    label: "Move right",
    className: "col-start-3 row-start-2",
  },
];

export function OfficeCanvas({
  colleagues,
  self,
  onMove,
  disabled = false,
  demo = false,
}: OfficeCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const latest = useRef({ colleagues, self, onMove, disabled });
  const bridgeRef = useRef<OfficeGameBridge | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const helpId = useId();
  latest.current = { colleagues, self, onMove, disabled };

  useEffect(() => {
    const parent = mountRef.current;
    if (!parent) return;
    let disposed = false;
    let game: Phaser.Game | undefined;
    let observer: ResizeObserver | undefined;
    const bridge: OfficeGameBridge = {
      directions: new Set(),
      read: () => latest.current,
      onMove: (position) => latest.current.onMove(position),
      onReady: () => {
        if (!disposed) setStatus("ready");
      },
    };
    bridgeRef.current = bridge;
    const clear = () => bridge.directions.clear();
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", clear);
    void import("@/lib/game/office-game")
      .then(({ createOfficeGame }) => {
        if (disposed) return;
        game = createOfficeGame(parent, bridge);
        observer = new ResizeObserver(() =>
          game?.scale.resize(parent.clientWidth, parent.clientHeight),
        );
        observer.observe(parent);
      })
      .catch(() => {
        if (!disposed) setStatus("error");
      });
    return () => {
      disposed = true;
      clear();
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", clear);
      observer?.disconnect();
      game?.destroy(true);
      bridgeRef.current = null;
    };
  }, []);

  function keyboard(event: KeyboardEvent<HTMLDivElement>, pressed: boolean) {
    const direction = KEY_DIRECTION[event.key];
    const tag = (event.target as HTMLElement).tagName;
    if (
      !direction ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      (event.target !== event.currentTarget && tag !== "CANVAS")
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    if (pressed && !disabled) bridgeRef.current?.directions.add(direction);
    else bridgeRef.current?.directions.delete(direction);
  }

  function touch(event: PointerEvent<HTMLButtonElement>, direction: Direction) {
    event.preventDefault();
    if (disabled) return;
    wrapperRef.current?.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    bridgeRef.current?.directions.add(direction);
  }

  return (
    <div className={demo ? "h-full" : "space-y-3"}>
      <div
        ref={wrapperRef}
        role="application"
        aria-label="Interactive office floor"
        aria-describedby={helpId}
        tabIndex={0}
        onKeyDown={(event) => keyboard(event, true)}
        onKeyUp={(event) => keyboard(event, false)}
        onBlur={() => bridgeRef.current?.directions.clear()}
        onPointerDown={(event) => {
          if ((event.target as HTMLElement).tagName !== "BUTTON") {
            wrapperRef.current?.focus({ preventScroll: true });
          }
        }}
        className={`relative overflow-hidden focus-visible:outline-4 focus-visible:outline-offset-[-4px] focus-visible:outline-ring ${demo ? "h-full min-h-[max(420px,56svh)] md:min-h-[100svh]" : "h-[60svh] min-h-[400px] rounded-2xl"}`}
      >
        <div
          ref={mountRef}
          className="absolute inset-0 [&_canvas]:block"
          aria-hidden="true"
        />
        {status !== "ready" && (
          <div
            role="status"
            className="pointer-events-none absolute inset-0 grid place-items-center bg-background/95 px-6 text-center text-sm text-muted-foreground"
          >
            {status === "loading"
              ? "Opening the office…"
              : "The office floor couldn’t load. Refresh to try again."}
          </div>
        )}
        <div className="absolute bottom-3 right-3 grid grid-cols-3 grid-rows-2 gap-1 rounded-2xl bg-card/75 p-2 backdrop-blur-sm sm:bottom-4 sm:right-4">
          {CONTROLS.map(({ direction, symbol, label, className }) => (
            <button
              key={direction}
              type="button"
              aria-label={label}
              disabled={disabled || status !== "ready"}
              onKeyDown={(event) => {
                if (event.key === " " || event.key === "Enter") {
                  event.preventDefault();
                  bridgeRef.current?.directions.add(direction);
                }
              }}
              onKeyUp={() => bridgeRef.current?.directions.delete(direction)}
              onPointerDown={(event) => touch(event, direction)}
              onPointerUp={() =>
                bridgeRef.current?.directions.delete(direction)
              }
              onPointerCancel={() =>
                bridgeRef.current?.directions.delete(direction)
              }
              onLostPointerCapture={() =>
                bridgeRef.current?.directions.delete(direction)
              }
              className={`${className} flex size-11 touch-none select-none items-center justify-center rounded-lg border border-border bg-card/90 text-lg text-secondary-foreground shadow-sm transition-colors hover:bg-secondary active:bg-accent disabled:opacity-40`}
            >
              {symbol}
            </button>
          ))}
        </div>
      </div>
      <p
        id={helpId}
        className={
          demo
            ? "sr-only"
            : "text-center text-xs leading-relaxed text-muted-foreground"
        }
      >
        Click the floor, then use <span className="font-semibold">W A S D</span>{" "}
        or arrow keys to walk. On touch screens, hold the direction buttons. Tab
        moves you out of the floor.
      </p>
    </div>
  );
}
