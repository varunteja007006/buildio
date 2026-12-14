"use client";

import { Button } from "@workspace/ui/components/button";
import { useState } from "react";

import { SPAWN } from "@/lib/office-map";
import type { Colleague } from "@/lib/types";

import { AccountPanel } from "./account-panel";
import { OfficeCanvas } from "./office-canvas";

const samples: Colleague[] = [
  {
    id: "aya",
    name: "Aya · demo",
    x: 434,
    y: 510,
    color: "peach",
    zone: "floor",
  },
  {
    id: "kai",
    name: "Kai · demo",
    x: 705,
    y: 402,
    color: "sky",
    zone: "lounge",
  },
  {
    id: "jo",
    name: "Jo · demo",
    x: 745,
    y: 256,
    color: "violet",
    zone: "huddle",
  },
];
const self: Colleague = {
  ...SPAWN,
  id: "preview",
  name: "You",
  color: "mint",
  zone: "floor",
  isSelf: true,
};
const steps = [
  [
    "Welcome to Floorly",
    "Take a look around your team’s shared office. The people here are examples. Your microphone stays off.",
  ],
  [
    "Take a walk",
    "Find the violet You label. Focus the floor and use the arrow keys or WASD, or hold a direction button.",
  ],
  [
    "Talk nearby",
    "In a live office, choose Join voice to talk. Walk closer in the same area to hear people more clearly. All areas are shared.",
  ],
] as const;

export function PreviewOffice({
  onLeave,
  configured = false,
}: {
  onLeave?: () => void;
  configured?: boolean;
}) {
  const [step, setStep] = useState(0);
  const current = steps[step];
  const exit = onLeave
    ? "Back to lobby"
    : configured
      ? "Sign in"
      : "Explore freely";
  return (
    <main className="grid bg-background text-foreground md:grid-cols-[320px_minmax(0,1fr)]">
      <section className="flex flex-col justify-between gap-4 p-5 md:p-7">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xl font-bold tracking-tight">
              <span className="text-primary">◈</span> floorly
            </span>
            {current && (
              <span className="text-xs font-semibold text-muted-foreground">
                {step + 1} / {steps.length}
              </span>
            )}
          </div>
          {current && (
            <div className="mt-3 h-1 rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${(100 * (step + 1)) / steps.length}%` }}
              />
            </div>
          )}
        </div>
        {current ? (
          <div aria-live="polite">
            <h1 className="font-serif text-2xl font-semibold tracking-tight md:text-3xl">
              {current[0]}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground md:text-base">
              {current[1]}
            </p>
            <div className="mt-4 flex gap-2">
              {step > 0 && (
                <Button
                  variant="outline"
                  className="h-11"
                  onClick={() => setStep(step - 1)}
                >
                  Back
                </Button>
              )}
              <Button
                className="h-11 flex-1"
                onClick={() =>
                  step === 2 && onLeave ? onLeave() : setStep(step + 1)
                }
              >
                {step === 0 ? "Start tour" : step === 1 ? "Next" : exit}
              </Button>
            </div>
          </div>
        ) : configured ? (
          <AccountPanel />
        ) : (
          <h1 className="font-serif text-xl font-semibold">
            Explore at your own pace
          </h1>
        )}
        {current && step < 2 ? (
          <Button
            variant="ghost"
            className="h-11"
            onClick={() => (onLeave ? onLeave() : setStep(3))}
          >
            Skip tour · {exit}
          </Button>
        ) : !current ? (
          <Button variant="ghost" className="h-11" onClick={() => setStep(0)}>
            Replay tour
          </Button>
        ) : null}
      </section>
      <div className="relative min-w-0">
        <OfficeCanvas colleagues={samples} self={self} onMove={() => {}} demo />
        <span className="pointer-events-none absolute top-4 left-4 rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background">
          Demo office · Sample people
        </span>
      </div>
    </main>
  );
}
