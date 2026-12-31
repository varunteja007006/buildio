"use client";

import { Button } from "@workspace/ui/components/button";
import { Checkbox } from "@workspace/ui/components/checkbox";
import { Confetti, type ConfettiRef } from "@workspace/ui/components/confetti";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { GraduationCap, PartyPopper } from "lucide-react";
import { useRef, useState } from "react";

import { GoogleSignIn } from "@/components/auth/google-sign-in";
import { useProgress } from "@/hooks/use-progress";

const CONFETTI_OPTIONS = { particleCount: 140, spread: 75, origin: { y: 0.7 } };

export function ModuleCompletionControl({ moduleId }: { moduleId: string }) {
  const { isLoading, isAuthenticated, rows, setCompleted } = useProgress();
  const confettiRef = useRef<ConfettiRef>(null);
  const [pending, setPending] = useState(false);

  if (isLoading) {
    return <Skeleton className="my-8 h-20 w-full rounded-2xl" aria-hidden="true" />;
  }

  if (!isAuthenticated) {
    return (
      <section
        aria-label="Progress tracking"
        className="my-8 flex flex-col gap-3 rounded-2xl border bg-card p-5 sm:flex-row sm:items-center"
      >
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-medium">
            <GraduationCap className="size-4 text-primary" aria-hidden="true" />
            Track your progress
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in with Google to mark modules complete and pick up where you
            left off on any device.
          </p>
        </div>
        <GoogleSignIn label="Sign in" />
      </section>
    );
  }

  const completed = rows.get(moduleId)?.status === "completed";

  const toggle = async () => {
    setPending(true);
    try {
      await setCompleted(moduleId, !completed);
      if (!completed) void confettiRef.current?.fire(CONFETTI_OPTIONS);
    } finally {
      setPending(false);
    }
  };

  return (
    <section
      aria-label="Module completion"
      className="relative my-8 rounded-2xl border bg-card p-5"
    >
      <Confetti
        ref={confettiRef}
        manualstart
        options={CONFETTI_OPTIONS}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      />
      <div className="flex flex-wrap items-center gap-3">
        <Checkbox
          checked={completed}
          onCheckedChange={() => void toggle()}
          aria-label={completed ? "Mark as not completed" : "Mark as completed"}
        />
        <div className="min-w-0 flex-1">
          <p className="font-medium">
            {completed ? "Module completed" : "Finish this module?"}
          </p>
          <p className="text-sm text-muted-foreground">
            {completed
              ? "Nice work — it stays checked in your sidebar and dashboard."
              : "Mark it complete to celebrate and track it on your dashboard."}
          </p>
        </div>
        <Button
          variant={completed ? "outline" : "default"}
          onClick={() => void toggle()}
          disabled={pending}
        >
          {completed ? (
            <>
              <PartyPopper aria-hidden="true" /> Completed
            </>
          ) : (
            "Mark complete"
          )}
        </Button>
      </div>
    </section>
  );
}
