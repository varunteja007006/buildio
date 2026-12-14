import { v } from "convex/values";

import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import {
  hasSantaContent,
  loadSantaMergeData,
  SantaMergeBudget,
  SantaMergeTooLarge,
} from "./lib/santaMergeData";
import { blockerReason, inspectMergeRooms } from "./lib/santaMergeRooms";
import { googleAccount } from "./utils";

const sourceArgs = { sourceId: v.id("santa_guests"), guestToken: v.string() };
const ready = v.object({
  status: v.literal("ready"),
  destinationId: v.id("santa_guests"),
  destinationName: v.string(),
  sourceName: v.string(),
  roomCount: v.number(),
  wishlistCount: v.number(),
  keepGuestName: v.boolean(),
});
const completed = v.object({
  status: v.literal("completed"),
  destinationId: v.id("santa_guests"),
});
const unavailable = v.object({ status: v.literal("unavailable") });
const oversized = v.object({ status: v.literal("oversized") });
const inconsistent = v.object({ status: v.literal("inconsistent") });
const blocked = v.object({
  status: v.literal("blocked"),
  rooms: v.array(
    v.object({
      roomName: v.string(),
      roomCode: v.string(),
      reason: blockerReason,
    }),
  ),
});

async function guestByToken(ctx: QueryCtx, token: string) {
  if (!token || token.length > 128) return null;
  const profile = await ctx.db
    .query("santa_guests")
    .withIndex("by_user_token", (q) => q.eq("user_token", token))
    .unique();
  return profile && !profile.authProvider && !profile.mergedInto
    ? profile
    : null;
}

// Shows the explicit save action to signed-in users who still have a guest profile in this browser.
export const availableGuest = query({
  args: { guestToken: v.string() },
  returns: v.union(v.null(), v.id("santa_guests")),
  handler: async (ctx, args) => {
    if (!(await googleAccount(ctx))) return null;
    return (await guestByToken(ctx, args.guestToken))?._id ?? null;
  },
});

async function prepareMerge(
  ctx: QueryCtx,
  {
    sourceId,
    guestToken,
  }: {
    sourceId: Id<"santa_guests">;
    guestToken: string;
  },
  expectedDestination?: Id<"santa_guests">,
) {
  const destination = await googleAccount(ctx);
  if (
    !destination ||
    (expectedDestination && destination._id !== expectedDestination)
  ) {
    return { status: "unavailable" } as const;
  }
  const receipt = await ctx.db.get(sourceId);
  if (receipt?.mergedInto === destination._id) {
    return { status: "completed", destinationId: destination._id } as const;
  }
  const source = await guestByToken(ctx, guestToken);
  if (!source || source._id !== sourceId)
    return { status: "unavailable" } as const;

  try {
    const budget = new SantaMergeBudget();
    const data = await loadSantaMergeData(ctx, sourceId, budget);
    if (
      data.missingRoom ||
      new Set(data.memberships.map((row) => row.roomId)).size !==
        data.memberships.length
    ) {
      return { status: "inconsistent" } as const;
    }
    const { blockers, duplicates } = await inspectMergeRooms(
      ctx,
      data,
      sourceId,
      destination._id,
      budget,
    );
    if (blockers.length) return { status: "blocked", rooms: blockers } as const;

    const keepGuestName =
      destination.lastGuestMergeAt === undefined &&
      !(await hasSantaContent(ctx, destination._id));
    return {
      status: "ready",
      source,
      destination,
      data,
      duplicates,
      keepGuestName,
    } as const;
  } catch (error) {
    if (error instanceof SantaMergeTooLarge)
      return { status: "oversized" } as const;
    throw error;
  }
}

export const preview = query({
  args: sourceArgs,
  returns: v.union(
    ready,
    completed,
    unavailable,
    oversized,
    inconsistent,
    blocked,
  ),
  handler: async (ctx, args) => {
    const result = await prepareMerge(ctx, args);
    if (result.status !== "ready") return result;
    return {
      status: "ready" as const,
      destinationId: result.destination._id,
      destinationName: result.destination.username,
      sourceName: result.source.username,
      roomCount: result.data.rooms.size,
      wishlistCount: result.data.wishes.length,
      keepGuestName: result.keepGuestName,
    };
  },
});

export const merge = mutation({
  args: { ...sourceArgs, destinationId: v.id("santa_guests") },
  returns: v.union(completed, unavailable, oversized, inconsistent, blocked),
  handler: async (ctx, args) => {
    const result = await prepareMerge(ctx, args, args.destinationId);
    if (result.status !== "ready") return result;
    const { source, destination, data, duplicates, keepGuestName } = result;
    const { db } = ctx;
    const resolve = (id: Id<"santa_guests">) =>
      id === source._id ? destination._id : id;

    for (const room of data.rooms.values()) {
      const patch = {
        ...(room.ownerId === source._id && { ownerId: destination._id }),
        ...(room.santaHostId === source._id && {
          santaHostId: destination._id,
        }),
      };
      if (Object.keys(patch).length) await db.patch(room._id, patch);
    }
    for (const member of data.memberships) {
      const duplicate = duplicates.get(member._id);
      if (duplicate) {
        if (member.created_at < duplicate.created_at) {
          await db.patch(duplicate._id, { created_at: member.created_at });
        }
        await db.delete(member._id);
      } else {
        await db.patch(member._id, { userId: destination._id });
      }
    }
    for (const wish of data.wishes) {
      await db.patch(wish._id, { owner_user_id: destination._id });
    }
    for (const assignment of data.assignments) {
      await db.patch(assignment._id, {
        santa_user_id: resolve(assignment.santa_user_id),
        recipient_user_id: resolve(assignment.recipient_user_id),
      });
    }

    const now = Date.now();
    await db.patch(destination._id, {
      ...(keepGuestName && { username: source.username }),
      emoji: keepGuestName ? source.emoji : (destination.emoji ?? source.emoji),
      role: keepGuestName ? source.role : (destination.role ?? source.role),
      lastGuestMergeAt: now,
    });
    await db.replace(source._id, {
      username: "Merged guest",
      created_at: source.created_at,
      user_token: crypto.randomUUID(),
      mergedInto: destination._id,
      mergedAt: now,
    });
    return { status: "completed" as const, destinationId: destination._id };
  },
});
