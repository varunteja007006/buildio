"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Progress } from "@workspace/ui/components/progress";

import { useProgress } from "@/hooks/use-progress";
import type { LearningManifest } from "@/lib/content";
import { sectionProgress } from "@/lib/progress";

/** Collection cards with per-phase completion chips. */
export function CollectionsOverview({
  manifest,
}: {
  manifest: LearningManifest;
}) {
  const { isLoading, isAuthenticated, rows } = useProgress();

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {manifest.collections.map((collection) => {
        const sectionChips = collection.sections.map((section) => {
          const progress = isAuthenticated
            ? sectionProgress([...rows.values()], section.modules.map((module) => module.id))
            : { completed: 0, total: section.modules.length, percent: 0 };
          return { section, progress };
        });
        const done = sectionChips.reduce((sum, chip) => sum + chip.progress.completed, 0);
        const total = sectionChips.reduce((sum, chip) => sum + chip.progress.total, 0);
        const percent = total > 0 ? Math.round((done / total) * 100) : 0;

        return (
          <Card key={collection.id}>
            <CardHeader>
              <CardTitle className="text-base">{collection.title}</CardTitle>
              <CardDescription>{collection.description}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              <Progress
                value={isLoading ? null : percent}
                aria-label={`${collection.title} progress`}
              />
              <ul className="flex flex-wrap gap-1.5 text-xs">
                {sectionChips.map(({ section, progress }) => (
                  <li
                    key={section.id}
                    className="rounded-full border bg-muted/40 px-2.5 py-1 text-muted-foreground"
                  >
                    {section.title}
                    {isAuthenticated && !isLoading && (
                      <span className="ms-1.5 tabular-nums">
                        {progress.completed}/{progress.total}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
