import { v } from "convex/values";

import { query } from "./_generated/server";
import { billExpiresAt } from "./lib/billRetention";
import { billSummaryShape } from "./lib/billSummaryShape";

/** The live group subscription reads only metadata and its maintained totals. */
export const getGroup = query({
  args: { groupId: v.id("bill_groups") },
  returns: v.union(
    v.object({
      name: v.string(),
      currency: v.string(),
      expiresAt: v.number(),
      members: v.array(
        v.object({
          id: v.id("bill_members"),
          name: v.string(),
          paymentDetails: v.optional(v.string()),
        }),
      ),
      summary: v.union(billSummaryShape, v.null()),
      summaryError: v.optional(v.string()),
    }),
    v.null(),
  ),
  handler: async (ctx, { groupId }) => {
    const group = await ctx.db.get(groupId);
    if (!group) return null;
    const members = await ctx.db
      .query("bill_members")
      .withIndex("by_group", (q) => q.eq("groupId", groupId))
      .take(50);
    return {
      name: group.name,
      currency: group.currency,
      expiresAt: billExpiresAt(group.created_at),
      members: members.map((m) => ({
        id: m._id,
        name: m.name,
        paymentDetails: m.payment_details,
      })),
      summary: group.summary ?? null,
      summaryError: group.summary_error,
    };
  },
});
