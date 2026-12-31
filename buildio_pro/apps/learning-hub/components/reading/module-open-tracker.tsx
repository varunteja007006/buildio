"use client";

import { useEffect, useRef } from "react";

import { useProgress } from "@/hooks/use-progress";

/** Fires `markOpened` once per module visit once Google sign-in has resolved. */
export function ModuleOpenTracker({ moduleId }: { moduleId: string }) {
  const { isAuthenticated, markOpened } = useProgress();
  const sent = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || sent.current) return;
    sent.current = true;
    markOpened(moduleId).catch(() => {});
  }, [isAuthenticated, markOpened, moduleId]);

  return null;
}
