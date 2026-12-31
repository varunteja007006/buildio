"use client";

import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { BookOpen } from "lucide-react";
import Link from "next/link";

import type { ManifestModule } from "@/lib/content";
import type { ProgressRow } from "@/lib/progress";
import { mostRecentlyOpened } from "@/lib/progress";

/** "Pick up where you left off" — the module with the newest openedAt. */
export function ContinueReadingCard({
  modules,
  rows,
}: {
  modules: ManifestModule[];
  rows: Map<string, ProgressRow>;
}) {
  const recent = mostRecentlyOpened([...rows.values()]);
  const byId = new Map(modules.map((module) => [module.id, module]));
  const target = recent ? byId.get(recent.moduleId) : undefined;
  const fallback = modules[0];

  if (!target && !fallback) return null;
  const entry = target ?? fallback;
  if (!entry) return null;
  const completed = recent?.status === "completed";

  return (
    <Card>
      <CardHeader>
        <CardDescription className="flex items-center gap-2">
          <BookOpen className="size-4 text-primary" aria-hidden="true" />
          {target ? "Continue reading" : "Start reading"}
        </CardDescription>
        <CardTitle className="text-base">{entry.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <Button size="sm" nativeButton={false} render={<Link href={`/${entry.id}`} />}>
          {completed ? "Revisit module" : "Open module"}
        </Button>
      </CardContent>
    </Card>
  );
}

export function ContinueReadingSkeleton() {
  return <Skeleton className="h-40 rounded-2xl" aria-hidden="true" />;
}
