"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { usePaginatedQuery } from "convex/react";

import type { Payment } from "@/components/settlement-card";

export function PaymentHistory({
  groupId,
  recordedId,
  undoingId,
  describe,
  onUndo,
}: {
  groupId: string;
  recordedId?: string;
  undoingId: string | null;
  describe: (payment: Payment) => string;
  onUndo: (id: string) => void;
}) {
  const { results, status, loadMore } = usePaginatedQuery(
    api.billHistory.payments,
    { groupId: groupId as Id<"bill_groups"> },
    { initialNumItems: 20 },
  );
  return (
    <section className="space-y-2" aria-label="Recorded repayments">
      <h3 className="text-sm font-medium">Manually recorded repayments</h3>
      {status === "LoadingFirstPage" && (
        <p role="status">Loading repayments…</p>
      )}
      <ul className="space-y-2">
        {results.map((payment) => (
          <li
            key={payment.id}
            className={cn(
              "flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm",
              payment.id === recordedId &&
                "motion-safe:animate-in motion-safe:zoom-in-98 motion-safe:duration-200",
            )}
          >
            <span>
              {describe(payment)}
              <span className="block text-xs text-muted-foreground">
                Recorded {new Date(payment.createdAt).toLocaleString()}
              </span>
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={undoingId !== null}
              onClick={() => onUndo(payment.id)}
              aria-label={`Undo payment ${describe(payment)}`}
            >
              Undo record
            </Button>
          </li>
        ))}
      </ul>
      {(status === "CanLoadMore" || status === "LoadingMore") && (
        <Button
          variant="outline"
          disabled={status === "LoadingMore"}
          onClick={() => loadMore(20)}
        >
          Load older repayments
        </Button>
      )}
    </section>
  );
}
