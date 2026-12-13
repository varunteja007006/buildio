import { v } from "convex/values";

import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, mutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import {
  applyExpenseTotal,
  applyPaymentTotal,
  emptyBillSummary,
} from "./lib/billSummaryMath";
import type { BillSummary } from "./lib/billSummaryMath";
import { billSummaryShape } from "./lib/billSummaryShape";

/** Writes and summary changes share a transaction. Versioning protects legacy backfills. */
export async function updateBillSummary(
  ctx: MutationCtx,
  groupId: Id<"bill_groups">,
  change: (summary: BillSummary) => void,
) {
  const group = await ctx.db.get(groupId);
  if (!group) throw new Error("Group not found");
  if (group.summary) change(group.summary);
  await ctx.db.patch(groupId, {
    summary: group.summary,
    ledger_version: (group.ledger_version ?? 0) + 1,
  });
}

export function requireBillSummary(group: Doc<"bill_groups">) {
  if (!group.summary)
    throw new Error("Trip totals are preparing. Please wait and try again.");
  return group.summary;
}

/** Idempotent on-demand upgrade; new groups already have a summary. */
export const ensure = mutation({
  args: { groupId: v.id("bill_groups") },
  returns: v.null(),
  handler: async (ctx, { groupId }) => {
    const group = await ctx.db.get(groupId);
    if (!group || group.summary || group.summary_building) return null;
    await ctx.db.patch(groupId, {
      summary_building: true,
      summary_error: undefined,
    });
    await ctx.scheduler.runAfter(0, internal.billSummary.build, {
      groupId,
      version: group.ledger_version ?? 0,
      phase: "expenses",
      cursor: null,
      summary: emptyBillSummary(),
    });
    return null;
  },
});

/** Read at most 100 records per transaction; never publish a partial ledger. */
export const build = internalMutation({
  args: {
    groupId: v.id("bill_groups"),
    version: v.number(),
    phase: v.union(v.literal("expenses"), v.literal("payments")),
    cursor: v.union(v.string(), v.null()),
    summary: billSummaryShape,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const group = await ctx.db.get(args.groupId);
    if (!group || group.summary) return null;
    // An edit during the scan invalidates its snapshot. Restart rather than double count.
    if ((group.ledger_version ?? 0) !== args.version) {
      await ctx.scheduler.runAfter(0, internal.billSummary.build, {
        groupId: args.groupId,
        version: group.ledger_version ?? 0,
        phase: "expenses",
        cursor: null,
        summary: emptyBillSummary(),
      });
      return null;
    }
    try {
      const { summary } = args;
      let phase = args.phase;
      let cursor: string | null;
      let done = false;
      if (phase === "expenses") {
        const result = await ctx.db
          .query("bill_expenses")
          .withIndex("by_group_and_deleted_at", (q) =>
            q.eq("groupId", args.groupId).eq("deleted_at", undefined),
          )
          .paginate({ cursor: args.cursor, numItems: 100 });
        result.page.forEach((expense) =>
          applyExpenseTotal(summary, expense, 1),
        );
        cursor = result.isDone ? null : result.continueCursor;
        if (result.isDone) phase = "payments";
      } else {
        const result = await ctx.db
          .query("bill_payments")
          .withIndex("by_group_and_voided_at", (q) =>
            q.eq("groupId", args.groupId).eq("voided_at", undefined),
          )
          .paginate({ cursor: args.cursor, numItems: 100 });
        result.page.forEach((payment) =>
          applyPaymentTotal(summary, payment, 1),
        );
        cursor = result.continueCursor;
        done = result.isDone;
      }
      if (done) {
        await ctx.db.patch(args.groupId, { summary, summary_building: false });
      } else {
        await ctx.scheduler.runAfter(0, internal.billSummary.build, {
          ...args,
          phase,
          cursor,
          summary,
        });
      }
    } catch {
      await ctx.db.patch(args.groupId, {
        summary_building: false,
        summary_error:
          "Trip totals could not be prepared. Retry, or download the bill to inspect its records.",
      });
    }
    return null;
  },
});
