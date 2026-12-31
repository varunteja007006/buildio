// Pure progress computations shared by hooks/components and `tests/*.test.mjs`.
// Deliberately free of Convex and manifest imports.

export type ProgressStatus = "in_progress" | "completed";

export type ProgressRow = {
  moduleId: string;
  status: ProgressStatus;
  completedAt?: number;
  openedAt: number;
  updatedAt: number;
};

export type SectionProgress = {
  completed: number;
  total: number;
  percent: number;
};

export function completedCount(rows: ProgressRow[]): number {
  return rows.filter((row) => row.status === "completed").length;
}

/** Percent 0–100 of completed modules; 0 when there is nothing to track. */
export function overallPercent(
  rows: ProgressRow[],
  totalModules: number,
): number {
  if (totalModules <= 0) return 0;
  const percent = (completedCount(rows) / totalModules) * 100;
  return Math.min(100, Math.round(percent));
}

export function sectionProgress(
  rows: ProgressRow[],
  moduleIds: string[],
): SectionProgress {
  const ids = new Set(moduleIds);
  const scoped = rows.filter((row) => ids.has(row.moduleId));
  const completed = completedCount(scoped);
  const percent =
    moduleIds.length > 0 ? Math.round((completed / moduleIds.length) * 100) : 0;
  return { completed, total: moduleIds.length, percent };
}

/** The module the reader last opened, or null before any progress exists. */
export function mostRecentlyOpened(rows: ProgressRow[]): ProgressRow | null {
  let latest: ProgressRow | null = null;
  for (const row of rows) {
    if (!latest || row.openedAt > latest.openedAt) latest = row;
  }
  return latest;
}

/** Completed rows, most recent first. */
export function recentlyCompleted(
  rows: ProgressRow[],
  limit = 5,
): ProgressRow[] {
  return rows
    .filter(
      (row) => row.status === "completed" && row.completedAt !== undefined,
    )
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
    .slice(0, limit);
}

export function isModuleCompleted(
  rows: ProgressRow[],
  moduleId: string,
): boolean {
  return rows.some(
    (row) => row.moduleId === moduleId && row.status === "completed",
  );
}
