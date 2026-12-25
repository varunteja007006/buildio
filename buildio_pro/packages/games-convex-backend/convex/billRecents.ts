import { ConvexError, v } from "convex/values";

import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { googleAccount } from "./utils";

const limit = 50;

async function accountId(ctx: QueryCtx) {
  const account = await googleAccount(ctx);
  if (!account) throw new ConvexError("Sign in to access recent bills.");
  return account._id;
}

function history(ctx: QueryCtx, id: Id<"santa_guests">) {
  return ctx.db
    .query("bill_recents")
    .withIndex("by_accountId_and_viewedAt", (q) => q.eq("accountId", id))
    .order("desc");
}

function find(
  ctx: QueryCtx,
  id: Id<"santa_guests">,
  groupId: Id<"bill_groups">,
) {
  return ctx.db
    .query("bill_recents")
    .withIndex("by_accountId_and_groupId", (q) =>
      q.eq("accountId", id).eq("groupId", groupId),
    )
    .unique();
}

export const list = query({
  args: {},
  returns: v.array(
    v.object({ groupId: v.id("bill_groups"), name: v.string() }),
  ),
  handler: async (ctx) => {
    const rows = await history(ctx, await accountId(ctx)).take(limit);
    const groups = await Promise.all(
      rows.map((row) => ctx.db.get(row.groupId)),
    );
    return groups.flatMap((group) =>
      group ? [{ groupId: group._id, name: group.name }] : [],
    );
  },
});

export const remember = mutation({
  args: { groupId: v.id("bill_groups") },
  returns: v.null(),
  handler: async (ctx, { groupId }) => {
    const id = await accountId(ctx);
    if (!(await ctx.db.get(groupId))) return null;
    const existing = await find(ctx, id, groupId);
    const viewedAt = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, { viewedAt });
    } else {
      await ctx.db.insert("bill_recents", { accountId: id, groupId, viewedAt });
      const oldest = (await history(ctx, id).take(limit + 1))[limit];
      if (oldest) await ctx.db.delete(oldest._id);
    }
    return null;
  },
});

// Moves anonymous history from one browser into the signed-in account.
// groupIds are ordered newest first (localStorage array order); the local
// history has no timestamps, so recency is derived from the array position.
export const migrate = mutation({
  args: { groupIds: v.array(v.id("bill_groups")) },
  returns: v.null(),
  handler: async (ctx, { groupIds }) => {
    const id = await accountId(ctx);
    const unique = [...new Set(groupIds)].slice(0, limit);
    const now = Date.now();
    for (const [position, groupId] of unique.entries()) {
      if (!(await ctx.db.get(groupId))) continue; // dead links are dropped
      const viewedAt = now - position;
      const existing = await find(ctx, id, groupId);
      if (existing) {
        if (existing.viewedAt < viewedAt)
          await ctx.db.patch(existing._id, { viewedAt });
      } else {
        await ctx.db.insert("bill_recents", {
          accountId: id,
          groupId,
          viewedAt,
        });
        const oldest = (await history(ctx, id).take(limit + 1))[limit];
        if (oldest) await ctx.db.delete(oldest._id);
      }
    }
    return null;
  },
});

export const forget = mutation({
  args: { groupId: v.id("bill_groups") },
  returns: v.null(),
  handler: async (ctx, { groupId }) => {
    const row = await find(ctx, await accountId(ctx), groupId);
    if (row) await ctx.db.delete(row._id);
    return null;
  },
});
