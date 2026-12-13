import { v } from "convex/values";

import { mutation } from "./_generated/server";
import { loadBillGroup } from "./billHelpers";
import { requireBillSummary, updateBillSummary } from "./billSummary";
import { applyPaymentTotal, billMemberSummaries } from "./lib/billSummaryMath";
import { validateRepayment } from "./lib/billMath";

/** Manual ledger, not bank verification. Anyone with the group link can record/undo. */
export const recordPayment = mutation({
  args: {
    groupId: v.id("bill_groups"),
    fromId: v.id("bill_members"),
    toId: v.id("bill_members"),
    amountCents: v.number(),
    expectedCurrency: v.optional(v.string()),
  },
  returns: v.id("bill_payments"),
  handler: async (ctx, args) => {
    const { group, members } = await loadBillGroup(ctx, args.groupId);
    if (
      args.expectedCurrency !== undefined &&
      group.currency !== args.expectedCurrency
    ) {
      throw new Error(
        "Group currency changed. Check the latest balances before recording a payment.",
      );
    }
    const balances = billMemberSummaries(
      requireBillSummary(group),
      members.map((m) => m._id),
    );
    // Recheck in the transaction so concurrent/stale clicks cannot overpay.
    validateRepayment(balances, args);
    const payment = {
      groupId: args.groupId,
      from_id: args.fromId,
      to_id: args.toId,
      amount_cents: args.amountCents,
      created_at: Date.now(),
    };
    await updateBillSummary(ctx, args.groupId, (summary) =>
      applyPaymentTotal(summary, payment, 1),
    );
    return await ctx.db.insert("bill_payments", payment);
  },
});

export const undoPayment = mutation({
  args: { groupId: v.id("bill_groups"), paymentId: v.id("bill_payments") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const payment = await ctx.db.get(args.paymentId);
    if (!payment || payment.groupId !== args.groupId)
      throw new Error("Payment not found");
    if (!payment.voided_at) {
      await updateBillSummary(ctx, args.groupId, (summary) =>
        applyPaymentTotal(summary, payment, -1),
      );
      await ctx.db.patch(payment._id, { voided_at: Date.now() });
    }
    return null;
  },
});
