"use client";

import { UserRound } from "lucide-react";

/** Compact badge showing how many people share an expense. */
export function ParticipantShare({
  count,
  total,
  names,
}: {
  count: number;
  total: number;
  names: string;
}) {
  return (
    <span
      title={`Shared by ${names}`}
      className="flex min-w-0 items-start gap-1 text-xs text-muted-foreground"
    >
      <UserRound className="mt-0.5 size-3.5 shrink-0" />
      <span className="[overflow-wrap:anywhere]">
        {count === total ? "Everyone" : names}
      </span>
    </span>
  );
}
