"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useCallback, useMemo } from "react";

import type { ProgressRow } from "@/lib/progress";

/**
 * Client progress store over the shared backend's `learningHub` module.
 * Queries are skipped until Google sign-in resolves so unauthenticated
 * visitors never trigger the backend's "Sign in to track progress." error.
 */
export function useProgress() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const rowsQuery = useQuery(
    api.learningHub.listMyProgress,
    isAuthenticated ? {} : "skip",
  );

  const markOpenedMutation = useMutation(api.learningHub.markOpened);
  const setCompletedMutation = useMutation(api.learningHub.setCompleted);
  const resetProgressMutation = useMutation(api.learningHub.resetProgress);

  const rows = useMemo(() => {
    const map = new Map<string, ProgressRow>();
    for (const row of rowsQuery ?? []) map.set(row.moduleId, row);
    return map;
  }, [rowsQuery]);

  const markOpened = useCallback(
    (moduleId: string) => markOpenedMutation({ moduleId }),
    [markOpenedMutation],
  );

  const setCompleted = useCallback(
    (moduleId: string, completed: boolean) =>
      setCompletedMutation({ moduleId, completed }),
    [setCompletedMutation],
  );

  const resetProgress = useCallback(
    () => resetProgressMutation({}),
    [resetProgressMutation],
  );

  return { isLoading, isAuthenticated, rows, markOpened, setCompleted, resetProgress };
}
