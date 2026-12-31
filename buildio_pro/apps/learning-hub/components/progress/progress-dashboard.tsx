"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { BookOpen, Clock, Layers } from "lucide-react";

import { ContinueReadingCard } from "@/components/progress/continue-reading-card";
import { ProgressRing } from "@/components/progress/progress-ring";
import { RecentCompletions } from "@/components/progress/recent-completions";
import { ResetProgress } from "@/components/progress/reset-progress";
import { SectionProgressList } from "@/components/progress/section-progress-list";
import { SignInPrompt } from "@/components/progress/sign-in-prompt";
import { useProgress } from "@/hooks/use-progress";
import type { LearningManifest } from "@/lib/content";
import { flatModules, totals } from "@/lib/content";
import { completedCount, overallPercent } from "@/lib/progress";

export function ProgressDashboard({
  manifest,
}: {
  manifest: LearningManifest;
}) {
  const { isLoading, isAuthenticated, rows } = useProgress();
  const modules = flatModules(manifest);
  const summary = totals(manifest);
  const rowsList = [...rows.values()];

  if (isLoading) return <DashboardSkeleton />;

  if (!isAuthenticated) {
    return (
      <div className="grid gap-4">
        <SignInPrompt />
      </div>
    );
  }

  const percent = overallPercent(rowsList, summary.modules);
  const done = completedCount(rowsList);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardDescription>Overall progress</CardDescription>
          <CardTitle className="text-base">
            {done} of {summary.modules} modules
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-4">
          <ProgressRing percent={percent} size={96} strokeWidth={9} />
          <ul className="grid gap-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <BookOpen className="size-4" aria-hidden="true" /> {summary.collections} collection
              {summary.collections === 1 ? "" : "s"}
            </li>
            <li className="flex items-center gap-2">
              <Layers className="size-4" aria-hidden="true" /> {summary.sections} phase
              {summary.sections === 1 ? "" : "s"}
            </li>
            <li className="flex items-center gap-2">
              <Clock className="size-4" aria-hidden="true" /> ~
              {summary.readingMinutes} min of reading
            </li>
          </ul>
        </CardContent>
      </Card>
      <ContinueReadingCard modules={modules} rows={rows} />
      <Card>
        <CardHeader>
          <CardDescription>Phase progress</CardDescription>
          <CardTitle className="text-base">Sections</CardTitle>
        </CardHeader>
        <CardContent>
          <SectionProgressList collections={manifest.collections} rows={rows} />
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardDescription>Recently completed</CardDescription>
          <CardTitle className="text-base">Finished modules</CardTitle>
        </CardHeader>
        <CardContent>
          <RecentCompletions modules={modules} rows={rows} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardDescription>Danger zone</CardDescription>
          <CardTitle className="text-base">Reset tracking</CardTitle>
        </CardHeader>
        <CardContent>
          <ResetProgress />
        </CardContent>
      </Card>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-3" aria-busy="true" aria-label="Loading progress">
      {["ring", "continue", "sections", "recent", "reset"].map((key) => (
        <Skeleton key={key} className="h-44 rounded-2xl" aria-hidden="true" />
      ))}
    </div>
  );
}
