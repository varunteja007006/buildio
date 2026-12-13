import { ConvexError, v } from "convex/values";

import { internal } from "./_generated/api";
import type { MutationCtx } from "./_generated/server";
import { internalMutation, mutation } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireMember, validateSessionId } from "./helpers";
import { MAX_SESSIONS, SESSION_TTL, SPAWN, validMove } from "./map";
import { sessionArgs } from "./validators";

async function findSession(
  ctx: MutationCtx,
  args: { officeId: Id<"offices">; sessionId: string },
) {
  validateSessionId(args.sessionId);
  const member = await requireMember(ctx, args.officeId);
  const session = await ctx.db
    .query("sessions")
    .withIndex("by_member_session", (q) =>
      q.eq("memberId", member._id).eq("sessionId", args.sessionId),
    )
    .unique();
  return { member, session };
}

async function upsertSession(
  ctx: MutationCtx,
  args: { officeId: Id<"offices">; sessionId: string },
) {
  const { member, session } = await findSession(ctx, args);
  const now = Date.now();
  if (session) {
    // Heartbeat writes are deliberately infrequent, even if a client spams them.
    if (now - session.lastSeen >= 10_000)
      await ctx.db.patch(session._id, { lastSeen: now });
    return;
  }
  const sessions = await ctx.db
    .query("sessions")
    .withIndex("by_office", (q) => q.eq("officeId", args.officeId))
    .take(MAX_SESSIONS);
  for (const expired of sessions.filter((s) => s.lastSeen <= now - SESSION_TTL))
    await ctx.db.delete(expired._id);
  const active = sessions.filter((s) => s.lastSeen > now - SESSION_TTL);
  if (
    active.length >= MAX_SESSIONS ||
    active.filter((s) => s.memberId === member._id).length >= 3
  ) {
    throw new ConvexError(
      "Too many open office tabs. Close another tab and try again.",
    );
  }
  const id = await ctx.db.insert("sessions", {
    ...args,
    memberId: member._id,
    ...SPAWN,
    lastSeen: now,
    lastMoveAt: now,
  });
  await ctx.scheduler.runAfter(SESSION_TTL, internal.presence.expire, { id });
}

export const enter = mutation({
  args: sessionArgs,
  returns: v.null(),
  handler: async (ctx, args) => {
    await upsertSession(ctx, args);
    return null;
  },
});

export const heartbeat = mutation({
  args: sessionArgs,
  returns: v.null(),
  handler: async (ctx, args) => {
    const { session } = await findSession(ctx, args);
    const now = Date.now();
    if (!session || session.lastSeen <= now - SESSION_TTL)
      throw new ConvexError(
        "Your office session expired. Re-enter the office.",
      );
    if (now - session.lastSeen >= 10_000)
      await ctx.db.patch(session._id, { lastSeen: now });
    return null;
  },
});

export const move = mutation({
  args: { ...sessionArgs, x: v.number(), y: v.number() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { session } = await findSession(ctx, args);
    if (!session)
      throw new ConvexError(
        "Your office session expired. Re-enter the office.",
      );
    const now = Date.now();
    if (session.lastSeen <= now - SESSION_TTL)
      throw new ConvexError(
        "Your office session expired. Re-enter the office.",
      );
    if (now - session.lastMoveAt < 150) return null;
    if (!validMove(session, args, now - session.lastMoveAt))
      throw new ConvexError("That movement is outside the office paths.");
    await ctx.db.patch(session._id, {
      x: args.x,
      y: args.y,
      lastMoveAt: now,
      lastSeen: now,
    });
    return null;
  },
});

export const leave = mutation({
  args: sessionArgs,
  returns: v.null(),
  handler: async (ctx, args) => {
    const { session } = await findSession(ctx, args);
    if (session) await ctx.db.delete(session._id);
    return null;
  },
});

export const expire = internalMutation({
  args: { id: v.id("sessions") },
  returns: v.null(),
  handler: async (ctx, { id }) => {
    const session = await ctx.db.get(id);
    if (!session) return null;
    const remaining = session.lastSeen + SESSION_TTL - Date.now();
    if (remaining <= 0) await ctx.db.delete(id);
    else
      await ctx.scheduler.runAfter(remaining, internal.presence.expire, { id });
    return null;
  },
});
