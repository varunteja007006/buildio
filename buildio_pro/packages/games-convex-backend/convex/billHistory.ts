import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { v } from "convex/values";

import { query } from "./_generated/server";
import {
  expenseShape,
  expenseView,
  paymentShape,
  paymentView,
} from "./billHelpers";

export const expenses = query({
  args: {
    groupId: v.id("bill_groups"),
    payerId: v.optional(v.id("bill_members")),
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(expenseShape),
  handler: async (ctx, args) => {
    if (!(await ctx.db.get(args.groupId))) throw new Error("Group not found");
    const table = ctx.db.query("bill_expenses");
    const records = args.payerId
      ? table.withIndex("by_group_and_payer_id_and_deleted_at", (q) =>
          q
            .eq("groupId", args.groupId)
            .eq("payer_id", args.payerId!)
            .eq("deleted_at", undefined),
        )
      : table.withIndex("by_group_and_deleted_at", (q) =>
          q.eq("groupId", args.groupId).eq("deleted_at", undefined),
        );
    const result = await records.order("desc").paginate({
      ...args.paginationOpts,
      numItems: Math.max(1, Math.min(50, args.paginationOpts.numItems)),
    });
    return { ...result, page: result.page.map(expenseView) };
  },
});

export const payments = query({
  args: {
    groupId: v.id("bill_groups"),
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(paymentShape),
  handler: async (ctx, args) => {
    if (!(await ctx.db.get(args.groupId))) throw new Error("Group not found");
    const result = await ctx.db
      .query("bill_payments")
      .withIndex("by_group_and_voided_at", (q) =>
        q.eq("groupId", args.groupId).eq("voided_at", undefined),
      )
      .order("desc")
      .paginate({
        ...args.paginationOpts,
        numItems: Math.max(1, Math.min(50, args.paginationOpts.numItems)),
      });
    return { ...result, page: result.page.map(paymentView) };
  },
});
