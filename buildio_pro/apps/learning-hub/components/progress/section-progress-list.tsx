"use client";

import { Progress } from "@workspace/ui/components/progress";

import type { ManifestCollection } from "@/lib/content";
import type { ProgressRow } from "@/lib/progress";
import { sectionProgress } from "@/lib/progress";

/** One bar per section (phase), showing completed/total modules. */
export function SectionProgressList({
  collections,
  rows,
}: {
  collections: ManifestCollection[];
  rows: Map<string, ProgressRow>;
}) {
  return (
    <div className="grid gap-4">
      {collections.map((collection) =>
        collection.sections.map((section) => {
          const progress = sectionProgress(
            [...rows.values()],
            section.modules.map((module) => module.id),
          );
          return (
            <div key={section.id} className="grid gap-1.5">
              <p className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate font-medium">{section.title}</span>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {progress.completed}/{progress.total}
                </span>
              </p>
              <Progress value={progress.percent} aria-label={`${section.title} progress`} />
            </div>
          );
        }),
      )}
    </div>
  );
}
