import { v } from "convex/values";

export const billSummaryShape = v.object({
  totalCents: v.number(),
  expenseCount: v.number(),
  paymentCount: v.number(),
  members: v.array(
    v.object({
      memberId: v.id("bill_members"),
      paidCents: v.number(),
      shareCents: v.number(),
      sentCents: v.number(),
      receivedCents: v.number(),
    }),
  ),
});
