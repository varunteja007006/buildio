"use client";

import { ProgressRing } from "@/components/progress/progress-ring";
import { useProgress } from "@/hooks/use-progress";
import { overallPercent } from "@/lib/progress";

/** Hero chip: overall completion across the whole manifest. */
export function HeroProgress({ totalModules }: { totalModules: number }) {
  const { isLoading, isAuthenticated, rows } = useProgress();
  const percent = overallPercent([...rows.values()], totalModules);

  return (
    <div className="flex items-center gap-4">
      <ProgressRing
        percent={percent}
        size={88}
        strokeWidth={8}
        label={`Overall progress ${percent}%`}
      />
      <p className="text-sm text-muted-foreground">
        {isLoading
          ? "Checking your progress…"
          : isAuthenticated
            ? `${percent}% of the path complete. Keep going — it is saved to your Google account.`
            : "Sign in with Google to track completed modules across devices."}
      </p>
    </div>
  );
}
