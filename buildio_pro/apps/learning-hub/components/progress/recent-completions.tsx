"use client";

import { Badge } from "@workspace/ui/components/badge";
import Link from "next/link";

import type { ManifestModule } from "@/lib/content";
import type { ProgressRow } from "@/lib/progress";
import { recentlyCompleted } from "@/lib/progress";

/** Modules marked complete, newest first. */
export function RecentCompletions({
  modules,
  rows,
}: {
  modules: ManifestModule[];
  rows: Map<string, ProgressRow>;
}) {
  const completions = recentlyCompleted([...rows.values()], 5);
  const byId = new Map(modules.map((module) => [module.id, module]));

  if (completions.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nothing completed yet — finish a module and it shows up here.
      </p>
    );
  }

  return (
    <ul className="grid gap-2 text-sm">
      {completions.map((row) => {
        const entry = byId.get(row.moduleId);
        if (!entry) return null;
        return (
          <li key={row.moduleId}>
            <Link
              href={`/${entry.id}`}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-accent"
            >
              {entry.number && (
                <Badge variant="secondary" className="tabular-nums">
                  {entry.number}
                </Badge>
              )}
              <span className="min-w-0 flex-1 truncate">{entry.title}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
