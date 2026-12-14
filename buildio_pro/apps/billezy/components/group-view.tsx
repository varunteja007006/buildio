"use client";

import { api } from "@workspace/games-convex-backend/convex/_generated/api";
import type { Id } from "@workspace/games-convex-backend/convex/_generated/dataModel";
import { Button } from "@workspace/ui/components/button";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import Link from "next/link";
import React, { useEffect } from "react";
import { toast } from "sonner";

import { ExpenseTrash } from "@/components/expense-trash";
import { GroupArchive } from "@/components/group-archive";
import { GroupHeader } from "@/components/group-header";
import { MemberExpenseCard } from "@/components/member-expense-card";
import type { SavePaymentDetails } from "@/components/member-payment-details";
import { MembersCard } from "@/components/members-card";
import { SettlementCard } from "@/components/settlement-card";
import { TripSummary } from "@/components/trip-summary";
import { forgetGroup, rememberGroup } from "@/lib/recent-groups";

export function GroupView({ groupId }: { groupId: string }) {
  const group = useQuery(api.billOverview.getGroup, {
    groupId: groupId as Id<"bill_groups">,
  });
  const ensureSummary = useMutation(api.billSummary.ensure);
  useEffect(() => {
    if (group && !group.summary && !group.summaryError) {
      ensureSummary({ groupId: groupId as Id<"bill_groups"> }).catch(() =>
        toast.error("Could not prepare trip totals. Reload to try again."),
      );
    }
  }, [group, groupId, ensureSummary]);
  const deleteExpense = useMutation(api.bills.deleteExpense);
  const restoreExpense = useMutation(api.billTrash.restoreExpense);
  const setMemberPaymentDetails = useMutation(
    api.billEdits.setMemberPaymentDetails,
  );
  const savePaymentDetails: SavePaymentDetails = (memberId, paymentDetails) =>
    setMemberPaymentDetails({
      groupId: groupId as Id<"bill_groups">,
      memberId,
      paymentDetails,
    });

  const { isAuthenticated, isLoading } = useConvexAuth();
  const remember = useMutation(api.billRecents.remember);
  const groupName = group?.name;
  const missing = group === null;
  useEffect(() => {
    if (isLoading) return;
    if (missing) {
      if (!isAuthenticated) forgetGroup(groupId);
    } else if (groupName !== undefined) {
      if (isAuthenticated) {
        void remember({ groupId: groupId as Id<"bill_groups"> }).catch(() =>
          toast.error("Could not sync this bill to your recent bills."),
        );
      } else rememberGroup({ groupId, name: groupName });
    }
  }, [groupName, missing, groupId, isAuthenticated, isLoading, remember]);

  if (group === undefined) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (group === null) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <h1 className="text-2xl font-semibold">Group not found</h1>
        <p className="text-muted-foreground">
          This calculation does not exist (anymore).
        </p>
        <Button
          nativeButton={false}
          render={<Link href="/">Start a new calculation</Link>}
        />
      </div>
    );
  }

  const handleDeleteExpense = (expenseId: string) => {
    const args = {
      groupId: groupId as Id<"bill_groups">,
      expenseId: expenseId as Id<"bill_expenses">,
    };
    deleteExpense(args)
      .then(() =>
        toast.success("Expense moved to deleted expenses", {
          action: {
            label: "Undo",
            onClick: () => {
              restoreExpense(args).catch(() =>
                toast.error(
                  "Could not restore the expense. Try the deleted expenses section.",
                ),
              );
            },
          },
        }),
      )
      .catch((error) => {
        toast.error("Failed to remove the expense");
        console.error(error);
      });
  };

  return (
    <div className="space-y-3">
      <GroupHeader
        groupId={groupId}
        name={group.name}
        currency={group.currency}
      />

      <GroupArchive groupId={groupId} expiresAt={group.expiresAt} />

      <MembersCard
        groupId={groupId}
        members={group.members}
        onSavePaymentDetails={savePaymentDetails}
      />

      {group.summary ? (
        <TripSummary
          groupId={groupId}
          members={group.members}
          summary={group.summary}
          currency={group.currency}
        />
      ) : group.summaryError ? (
        <div role="alert" className="space-y-2">
          <p>{group.summaryError}</p>
          <Button
            variant="outline"
            onClick={() =>
              ensureSummary({ groupId: groupId as Id<"bill_groups"> }).catch(
                () => toast.error("Could not retry trip totals."),
              )
            }
          >
            Retry trip totals
          </Button>
        </div>
      ) : (
        <p role="status">Preparing complete trip totals…</p>
      )}

      {group.summary && (
        <SettlementCard
          groupId={groupId}
          name={group.name}
          members={group.members}
          summary={group.summary}
          currency={group.currency}
          onSavePaymentDetails={savePaymentDetails}
        />
      )}

      <div className="space-y-3">
        <h2 className="sr-only">Expenses per person</h2>
        {group.members.map((member) => (
          <MemberExpenseCard
            key={member.id}
            groupId={groupId}
            member={member}
            members={group.members}
            totalCents={
              group.summary
                ? (group.summary.members.find(
                    (total) => total.memberId === member.id,
                  )?.paidCents ?? 0)
                : undefined
            }
            currency={group.currency}
            onDeleteExpense={handleDeleteExpense}
          />
        ))}
      </div>

      <ExpenseTrash
        groupId={groupId}
        members={group.members}
        currency={group.currency}
      />
    </div>
  );
}
