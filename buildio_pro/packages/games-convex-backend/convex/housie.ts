import { ConvexError, v } from "convex/values";

import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import {
  drawHousieNumber,
  HOUSIE_INTERVALS,
  validateHousieNumbers,
} from "./lib/housieDraw";

const roomArgs = { code: v.string(), hostToken: v.string() };

async function findRoom(ctx: QueryCtx, code: string) {
  return ctx.db
    .query("housie_rooms")
    .withIndex("by_code", (q) => q.eq("code", code))
    .unique();
}

async function requireHost(ctx: MutationCtx, code: string, hostToken: string) {
  const room = await findRoom(ctx, code);
  if (!room || room.hostToken !== hostToken) {
    throw new ConvexError("Only the host can control this room");
  }
  return room;
}

async function cancelAutopilot(ctx: MutationCtx, room: Doc<"housie_rooms">) {
  if (!room.autopilot) return;
  const job = await ctx.db.system.get(room.autopilot.jobId);
  if (job?.state.kind === "pending")
    await ctx.scheduler.cancel(room.autopilot.jobId);
}

async function scheduleNext(
  ctx: MutationCtx,
  room: Doc<"housie_rooms">,
  intervalSeconds: number,
) {
  const generation = room.generation + 1;
  const nextDrawAt = Date.now() + intervalSeconds * 1000;
  const jobId = await ctx.scheduler.runAt(
    nextDrawAt,
    internal.housie.autoDraw,
    {
      roomId: room._id,
      generation,
    },
  );
  await ctx.db.patch(room._id, {
    generation,
    lastActivityAt: Date.now(),
    autopilot: { intervalSeconds, nextDrawAt, jobId },
  });
}

export const createRoom = mutation({
  args: { ...roomArgs, numbers: v.array(v.number()) },
  returns: v.string(),
  handler: async (ctx, args) => {
    const uuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (
      !uuid.test(args.code) ||
      !uuid.test(args.hostToken) ||
      args.code === args.hostToken
    ) {
      throw new ConvexError("Invalid room credentials");
    }
    validateHousieNumbers(args.numbers);
    const existing = await findRoom(ctx, args.code);
    if (existing) {
      if (existing.hostToken !== args.hostToken)
        throw new ConvexError("Room already exists");
      return existing.code;
    }
    await ctx.db.insert("housie_rooms", {
      ...args,
      generation: 0,
      lastActivityAt: Date.now(),
    });
    return args.code;
  },
});

export const getRoom = query({
  args: { code: v.string(), hostToken: v.optional(v.string()) },
  returns: v.union(
    v.null(),
    v.object({
      numbers: v.array(v.number()),
      isHost: v.boolean(),
      autopilot: v.union(
        v.null(),
        v.object({ intervalSeconds: v.number(), nextDrawAt: v.number() }),
      ),
    }),
  ),
  handler: async (ctx, args) => {
    const room = await findRoom(ctx, args.code);
    if (!room) return null;
    return {
      numbers: room.numbers,
      isHost: room.hostToken === args.hostToken,
      autopilot: room.autopilot
        ? {
            intervalSeconds: room.autopilot.intervalSeconds,
            nextDrawAt: room.autopilot.nextDrawAt,
          }
        : null,
    };
  },
});

export const draw = mutation({
  args: roomArgs,
  returns: v.null(),
  handler: async (ctx, args) => {
    const room = await requireHost(ctx, args.code, args.hostToken);
    if (room.autopilot)
      throw new ConvexError("Pause autopilot before drawing manually");
    await ctx.db.patch(room._id, {
      numbers: drawHousieNumber(room.numbers),
      lastActivityAt: Date.now(),
    });
    return null;
  },
});

export const reset = mutation({
  args: roomArgs,
  returns: v.null(),
  handler: async (ctx, args) => {
    const room = await requireHost(ctx, args.code, args.hostToken);
    await cancelAutopilot(ctx, room);
    await ctx.db.patch(room._id, {
      numbers: [],
      autopilot: undefined,
      generation: room.generation + 1,
      lastActivityAt: Date.now(),
    });
    return null;
  },
});

export const setAutopilot = mutation({
  args: { ...roomArgs, intervalSeconds: v.union(v.number(), v.null()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const room = await requireHost(ctx, args.code, args.hostToken);
    const interval = args.intervalSeconds;
    if (
      interval !== null &&
      !HOUSIE_INTERVALS.some((value) => value === interval)
    ) {
      throw new ConvexError("Choose one of the preset draw intervals");
    }
    if (interval !== null && room.numbers.length >= 100)
      throw new ConvexError("All numbers have been called");
    await cancelAutopilot(ctx, room);
    if (interval === null) {
      await ctx.db.patch(room._id, {
        autopilot: undefined,
        generation: room.generation + 1,
        lastActivityAt: Date.now(),
      });
    } else {
      await scheduleNext(ctx, room, interval);
    }
    return null;
  },
});

export const autoDraw = internalMutation({
  args: { roomId: v.id("housie_rooms"), generation: v.number() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomId);
    if (!room?.autopilot || room.generation !== args.generation) return null;
    const numbers = drawHousieNumber(room.numbers);
    await ctx.db.patch(room._id, { numbers, lastActivityAt: Date.now() });
    if (numbers.length >= 100) {
      await ctx.db.patch(room._id, {
        autopilot: undefined,
        generation: room.generation + 1,
      });
    } else {
      await scheduleNext(ctx, room, room.autopilot.intervalSeconds);
    }
    return null;
  },
});
