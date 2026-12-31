"use client";

import {
  ScrollProgress,
  ScrollProgressProvider,
} from "@workspace/ui/components/animate-ui/primitives/animate/scroll-progress";

/** Fixed reading-progress bar tracking the whole page scroll. */
export function ReaderScrollProgress() {
  return (
    <ScrollProgressProvider global>
      <ScrollProgress className="fixed inset-x-0 top-0 z-50 h-1 bg-primary" />
    </ScrollProgressProvider>
  );
}
