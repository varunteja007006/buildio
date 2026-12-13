"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { Button } from "@workspace/ui/components/button";
import { usePaginatedQuery } from "convex/react";

import { formatMoney, splitExpense } from "@/lib/settlement";

/** Mounted only when the share accordion is expanded. Totals never use these pages. */
export function MemberShareHistory({
  groupId,
  memberId,
  members,
  currency,
}: {
  groupId: string;
  memberId: string;
  members: { id: string; name: string }[];
  currency: string;
}) {
  const { results, status, loadMore } = usePaginatedQuery(
    api.billHistory.expenses,
    { groupId: groupId as Id<"bill_groups"> },
    { initialNumItems: 20 },
  );
  return (
    <div className="space-y-2">
      {status === "LoadingFirstPage" && (
        <p role="status">Loading share details…</p>
      )}
      <ul className="space-y-2">
        {results.flatMap((expense) => {
          const shares = splitExpense(members, expense);
          const share = shares.find((s) => s.memberId === memberId);
          return share
            ? [
                <li key={expense.id} className="flex justify-between gap-2">
                  <span className="min-w-0 break-words">
                    {expense.description}
                    <span className="block text-xs text-muted-foreground">
                      Shared by {shares.length} · paid by{" "}
                      {members.find((m) => m.id === expense.payerId)?.name}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono">
                    {formatMoney(share.amountCents, currency)}
                  </span>
                </li>,
              ]
            : [];
        })}
      </ul>
      {(status === "CanLoadMore" || status === "LoadingMore") && (
        <Button
          variant="outline"
          size="sm"
          disabled={status === "LoadingMore"}
          onClick={() => loadMore(20)}
        >
          Load older share details
        </Button>
      )}
      {status !== "Exhausted" && (
        <p className="text-xs text-muted-foreground">
          Your total includes all expenses. Load older details to see more.
        </p>
      )}
    </div>
  );
}
