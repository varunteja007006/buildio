"use client";

import { HOUSIE_INTERVALS } from "@workspace/games-convex-backend/convex/lib/housieDraw";
import { Button } from "@workspace/ui/components/button";
import { useEffect, useState } from "react";

const intervalLabel = (seconds: number) =>
  seconds < 60 ? "30 sec" : `${Math.floor(seconds / 60)} min 30 sec`;

export function HousieAutopilot({
  autopilot,
  isHost,
  disabled,
  onChange,
}: {
  autopilot: { intervalSeconds: number; nextDrawAt: number } | null;
  isHost: boolean;
  disabled: boolean;
  onChange: (interval: number | null) => void;
}) {
  const [interval, setIntervalSeconds] = useState(30);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!autopilot) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [autopilot]);

  return (
    <section className="w-full rounded-lg border p-4" aria-label="Autopilot">
      <h2 className="font-semibold">Autopilot</h2>
      {isHost && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
          <label htmlFor="draw-interval" className="text-sm">
            Draw every
          </label>
          <select
            id="draw-interval"
            value={autopilot?.intervalSeconds ?? interval}
            disabled={disabled || !!autopilot}
            onChange={(event) => setIntervalSeconds(Number(event.target.value))}
            className="h-9 rounded-md border bg-background px-3 text-sm"
          >
            {HOUSIE_INTERVALS.map((seconds) => (
              <option key={seconds} value={seconds}>
                {intervalLabel(seconds)}
              </option>
            ))}
          </select>
          <Button
            variant={autopilot ? "secondary" : "default"}
            disabled={disabled}
            onClick={() => onChange(autopilot ? null : interval)}
          >
            {autopilot ? "Pause autopilot" : "Start autopilot"}
          </Button>
        </div>
      )}
      <p className="mt-2 text-sm text-muted-foreground" role="status">
        {autopilot
          ? `Drawing every ${intervalLabel(autopilot.intervalSeconds)}. ${now < autopilot.nextDrawAt ? `Next draw in ${Math.ceil((autopilot.nextDrawAt - now) / 1000)} sec.` : "Drawing next number…"}`
          : isHost
            ? "The first draw happens after the selected interval. Pause to draw manually."
            : "The host controls the draws."}
      </p>
      {autopilot && isHost && (
        <p className="mt-1 text-xs text-muted-foreground">
          Keeps drawing even if you close this tab. Stops after all 100 numbers.
        </p>
      )}
    </section>
  );
}
