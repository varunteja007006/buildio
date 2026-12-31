import { ConvexError, v } from "convex/values";

import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { googleAccount } from "./utils";

const MODULE_ID_LIMIT = 200;

const progressRow = v.object({
  moduleId: v.string(),
  status: v.union(v.literal("in_progress"), v.literal("completed")),
  completedAt: v.optional(v.number()),
  openedAt: v.number(),
  updatedAt: v.number(),
});

async function accountId(ctx: QueryCtx) {
  const account = await googleAccount(ctx);
  if (!account) throw new ConvexError("Sign in to track progress.");
  return account._id;
}

function row(
  ctx: QueryCtx,
  id: Id<"santa_guests">,
  moduleId: string,
) {
  return ctx.db
    .query("learning_progress")
    .withIndex("by_accountId_and_moduleId", (q) =>
      q.eq("accountId", id).eq("moduleId", moduleId),
    )
    .unique();
}

function validateModuleId(moduleId: string) {
  if (
    moduleId.length === 0 ||
    moduleId.length > MODULE_ID_LIMIT ||
    !/^[a-z0-9][a-z0-9/._-]*$/i.test(moduleId)
  ) {
    throw new ConvexError("Invalid module id.");
  }
}

export const listMyProgress = query({
  args: {},
  returns: v.array(progressRow),
  handler: async (ctx) => {
    const id = await accountId(ctx);
    return ctx.db
      .query("learning_progress")
      .withIndex("by_accountId", (q) => q.eq("accountId", id))
      .collect();
  },
});

export const markOpened = mutation({
  args: { moduleId: v.string() },
  returns: v.null(),
  handler: async (ctx, { moduleId }) => {
    validateModuleId(moduleId);
    const id = await accountId(ctx);
    const existing = await row(ctx, id, moduleId);
    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, { openedAt: now, updatedAt: now });
    } else {
      await ctx.db.insert("learning_progress", {
        accountId: id,
        moduleId,
        status: "in_progress",
        openedAt: now,
        updatedAt: now,
      });
    }
    return null;
  },
});

export const setCompleted = mutation({
  args: { moduleId: v.string(), completed: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { moduleId, completed }) => {
    validateModuleId(moduleId);
    const id = await accountId(ctx);
    const existing = await row(ctx, id, moduleId);
    const now = Date.now();
    if (completed) {
      if (existing) {
        await ctx.db.patch(existing._id, {
          status: "completed",
          completedAt: now,
          updatedAt: now,
        });
      } else {
        await ctx.db.insert("learning_progress", {
          accountId: id,
          moduleId,
          status: "completed",
          completedAt: now,
          openedAt: now,
          updatedAt: now,
        });
      }
    } else if (existing) {
      await ctx.db.patch(existing._id, {
        status: "in_progress",
        completedAt: undefined,
        updatedAt: now,
      });
    }
    return null;
  },
});

export const resetProgress = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const id = await accountId(ctx);
    const rows = await ctx.db
      .query("learning_progress")
      .withIndex("by_accountId", (q) => q.eq("accountId", id))
      .collect();
    for (const item of rows) await ctx.db.delete(item._id);
    return null;
  },
});
