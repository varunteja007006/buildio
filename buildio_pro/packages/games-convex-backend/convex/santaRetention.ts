import type { PaginationOptions } from "convex/server";
import { v } from "convex/values";

import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { getDrawScheduleState } from "./lib/santaDrawSchedule";
import { SANTA_PARTICIPANT_LIMIT } from "./lib/santaLimits";
import {
  exchangeRetainedSince,
  SANTA_RETENTION_MS,
} from "./lib/santaRetention";

const nextPhase = {
  chat: "santa_room_wishlist_items",
  santa_room_wishlist_items: "santa_room_games",
  santa_room_games: "santa_room_assignments",
  santa_room_assignments: undefined,
} as const;

async function sweepChat(
  ctx: MutationCtx,
  cutoff: number,
  pagination: PaginationOptions,
) {
  const batch = await ctx.db
    .query("santa_room_messages")
    .withIndex("by_creation_time")
    .order("desc")
    .paginate(pagination);

  for (const message of batch.page) {
    const assignment = await ctx.db.get(message.assignment_id);
    if (!assignment) {
      await ctx.db.delete(message._id);
      continue;
    }
    const room = await ctx.db.get(assignment.room_id);
    if (!room) {
      await ctx.db.delete(message._id);
      continue;
    }
    // Preserve activity from messages created before rooms tracked it.
    if (
      message.created_at > Math.max(cutoff, room.lastExchangeActivityAt ?? 0)
    ) {
      await ctx.db.patch(room._id, {
        lastExchangeActivityAt: message.created_at,
      });
    }
  }
  return batch;
}

async function canDeleteExchange(
  ctx: MutationCtx,
  roomId: Id<"santa_rooms">,
  game: Doc<"santa_room_games"> | null,
  cutoff: number,
) {
  const room = await ctx.db.get(roomId);
  if (!room) return true;
  if (exchangeRetainedSince(room, game) > cutoff) return false;
  if ((await getDrawScheduleState(ctx, game)).drawSchedule) return false;

  const [wishlist, assignment, membership] = await Promise.all([
    ctx.db
      .query("santa_room_wishlist_items")
      .withIndex("by_room_and_created_at", (q) =>
        q.eq("room_id", roomId).gt("created_at", cutoff),
      )
      .first(),
    ctx.db
      .query("santa_room_assignments")
      .withIndex("by_room_and_created_at", (q) =>
        q.eq("room_id", roomId).gt("created_at", cutoff),
      )
      .first(),
    ctx.db
      .query("santa_room_members")
      .withIndex("by_room", (q) => q.eq("roomId", roomId))
      .order("desc")
      .first(),
  ]);
  return !wishlist && !assignment && (membership?.created_at ?? 0) <= cutoff;
}

function messagesByAssignment(
  ctx: MutationCtx,
  assignmentId: Id<"santa_room_assignments">,
) {
  return ctx.db
    .query("santa_room_messages")
    .withIndex("by_assignment_and_created_at", (q) =>
      q.eq("assignment_id", assignmentId),
    );
}

export const deleteAssignmentChat = internalMutation({
  args: { assignmentId: v.id("santa_room_assignments") },
  returns: v.null(),
  handler: async (ctx, { assignmentId }): Promise<null> => {
    if (await ctx.db.get(assignmentId)) return null;
    const messages = await messagesByAssignment(ctx, assignmentId).take(100);
    for (const message of messages) await ctx.db.delete(message._id);
    if (messages.length === 100) {
      await ctx.scheduler.runAfter(
        0,
        internal.santaRetention.deleteAssignmentChat,
        {
          assignmentId,
        },
      );
    }
    return null;
  },
});

async function deleteAssignment(
  ctx: MutationCtx,
  assignmentId: Id<"santa_room_assignments">,
) {
  await ctx.db.delete(assignmentId);
  if (await messagesByAssignment(ctx, assignmentId).first()) {
    await ctx.scheduler.runAfter(
      0,
      internal.santaRetention.deleteAssignmentChat,
      {
        assignmentId,
      },
    );
  }
}

async function deleteExpiredGames(
  ctx: MutationCtx,
  cutoff: number,
  pagination: PaginationOptions,
) {
  const batch = await ctx.db
    .query("santa_room_games")
    .withIndex("by_created_at", (q) => q.lte("created_at", cutoff))
    .paginate({ ...pagination, numItems: 1 });

  for (const game of batch.page) {
    if (!(await canDeleteExchange(ctx, game.room_id, game, cutoff))) continue;
    const assignments = await ctx.db
      .query("santa_room_assignments")
      .withIndex("by_room", (q) => q.eq("room_id", game.room_id))
      .take(SANTA_PARTICIPANT_LIMIT + 1);
    // A draw and its pairings must disappear in the same transaction.
    if (assignments.length > SANTA_PARTICIPANT_LIMIT) continue;
    for (const assignment of assignments) {
      await deleteAssignment(ctx, assignment._id);
    }
    await ctx.db.delete(game._id);
  }
  return batch;
}

async function deleteExpiredExchangeData(
  ctx: MutationCtx,
  table: "santa_room_wishlist_items" | "santa_room_assignments",
  cutoff: number,
  pagination: PaginationOptions,
) {
  const batch = await ctx.db
    .query(table)
    .withIndex("by_created_at", (q) => q.lte("created_at", cutoff))
    .paginate(pagination);

  const eligibility = new Map<Id<"santa_rooms">, boolean>();
  for (const row of batch.page) {
    let expired = eligibility.get(row.room_id);
    if (expired === undefined) {
      const game = await ctx.db
        .query("santa_room_games")
        .withIndex("by_room", (q) => q.eq("room_id", row.room_id))
        .first();
      expired =
        (table === "santa_room_wishlist_items" || !game) &&
        (await canDeleteExchange(ctx, row.room_id, game, cutoff));
      eligibility.set(row.room_id, expired);
    }
    if (!expired) continue;
    if ("santa_user_id" in row) {
      await deleteAssignment(ctx, row._id);
    } else {
      await ctx.db.delete(row._id);
    }
  }
  return batch;
}

export const sweep = internalMutation({
  args: {
    phase: v.optional(
      v.union(
        v.literal("chat"),
        v.literal("santa_room_wishlist_items"),
        v.literal("santa_room_assignments"),
        v.literal("santa_room_games"),
      ),
    ),
    cursor: v.optional(v.string()),
    cutoff: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    const cutoff = args.cutoff ?? Date.now() - SANTA_RETENTION_MS;
    const phase = args.phase ?? "chat";
    const pagination = { cursor: args.cursor ?? null, numItems: 100 };

    let batch;
    if (phase === "chat") {
      batch = await sweepChat(ctx, cutoff, pagination);
    } else if (phase === "santa_room_games") {
      batch = await deleteExpiredGames(ctx, cutoff, pagination);
    } else {
      batch = await deleteExpiredExchangeData(ctx, phase, cutoff, pagination);
    }

    const followup = batch.isDone ? nextPhase[phase] : phase;
    if (followup) {
      await ctx.scheduler.runAfter(0, internal.santaRetention.sweep, {
        phase: followup,
        cursor: batch.isDone ? undefined : batch.continueCursor,
        cutoff,
      });
    }
    return null;
  },
});
