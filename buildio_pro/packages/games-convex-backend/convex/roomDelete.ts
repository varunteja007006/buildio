import { v } from "convex/values";

import { internal } from "./_generated/api";
import type { Doc, Id, TableNames } from "./_generated/dataModel";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { cancelPendingDraw } from "./lib/santaDrawSchedule";
import {
  findRoom,
  roomApp,
  roomId,
  roomTables,
  type RoomApp,
} from "./lib/roomApp";
import { getUserFromToken } from "./utils";

type AnyRoom = Doc<"poker_rooms"> | Doc<"scribble_rooms"> | Doc<"santa_rooms">;
type AnyRoomId = typeof roomId.type;
type AnyDocumentId = Id<TableNames>;
type RoomDeletion =
  | { ok: true; room: AnyRoom }
  | { ok: false; message: string };

const PURGE_BATCH = 100;
const POKER_STORY_BATCH = 25;
// Chat history per santa pairing can be long, so an assignment is only removed
// once its remaining messages fit in one batch and go away with it.
const SANTA_CHAT_BATCH = 200;

// Host transfer hands over room management, so a transferred host may delete
// the room too. Poker has no transfer, so only its creator may delete there.
function currentHostId(room: AnyRoom) {
  if ("santaHostId" in room) return room.santaHostId ?? room.ownerId;
  if ("scribbleHostId" in room) return room.scribbleHostId ?? room.ownerId;
  return room.ownerId;
}

export async function authorizeRoomDeletion(
  ctx: MutationCtx,
  args: { app: RoomApp; userToken: string; roomCode: string },
): Promise<RoomDeletion> {
  const tables = roomTables[args.app];
  const user = await getUserFromToken(ctx, tables.guests, args.userToken);
  if (!user.success) return { ok: false, message: user.message };

  const room = await findRoom(ctx, args.app, args.roomCode);
  if (!room) return { ok: false, message: "Room not found" };

  const isHost = room.ownerId === user.id || currentHostId(room) === user.id;
  if (!isHost) {
    return { ok: false, message: "Only the room host can delete this room" };
  }
  return { ok: true, room };
}

// A scheduled santa draw must not fire into a deleted room. The job may have
// finished already, which cancelPendingDraw tolerates.
async function cancelSantaDraws(ctx: MutationCtx, room: AnyRoomId) {
  const santaRoomId = ctx.db.normalizeId("santa_rooms", room);
  if (!santaRoomId) return;
  const games = ctx.db
    .query("santa_room_games")
    .withIndex("by_room", (q) => q.eq("room_id", santaRoomId));
  for await (const game of games) {
    if (game.drawSchedule) await cancelPendingDraw(ctx, game);
  }
}

export async function deleteAuthorizedRoom(
  ctx: MutationCtx,
  app: RoomApp,
  room: AnyRoom,
) {
  if (app === "santa") await cancelSantaDraws(ctx, room._id);
  await ctx.db.delete(room._id);
  // Children are purged in follow-up transactions to keep the delete fast.
  await ctx.scheduler.runAfter(0, internal.roomDelete.purgeDeletedRoom, {
    app,
    roomId: room._id,
  });
}

export const purgeDeletedRoom = internalMutation({
  args: { app: roomApp, roomId: roomId },
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    if (await purgeRoomChildren(ctx, args.app, args.roomId)) {
      await ctx.scheduler.runAfter(
        0,
        internal.roomDelete.purgeDeletedRoom,
        args,
      );
    }
    return null;
  },
});

async function deleteBatch(
  ctx: MutationCtx,
  rows: ReadonlyArray<{ _id: AnyDocumentId }>,
): Promise<boolean> {
  for (const row of rows) await ctx.db.delete(row._id);
  return rows.length === PURGE_BATCH;
}

// The room row is already gone: children are looked up by the room id alone.
// Each pass deletes one bounded batch per table and reports whether a table
// hit its cap, in which case the mutation reschedules itself.
async function purgeRoomChildren(
  ctx: MutationCtx,
  app: RoomApp,
  room: AnyRoomId,
): Promise<boolean> {
  if (app === "poker") {
    const pokerRoomId = ctx.db.normalizeId("poker_rooms", room);
    return pokerRoomId ? purgePokerRoom(ctx, pokerRoomId) : false;
  }
  if (app === "scribble") {
    const scribbleRoomId = ctx.db.normalizeId("scribble_rooms", room);
    return scribbleRoomId ? purgeScribbleRoom(ctx, scribbleRoomId) : false;
  }
  const santaRoomId = ctx.db.normalizeId("santa_rooms", room);
  return santaRoomId ? purgeSantaRoom(ctx, santaRoomId) : false;
}

async function purgePokerRoom(
  ctx: MutationCtx,
  roomId: Id<"poker_rooms">,
): Promise<boolean> {
  let more = false;

  const members = await ctx.db
    .query("poker_room_members")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .take(PURGE_BATCH);
  if (await deleteBatch(ctx, members)) more = true;

  const reactions = await ctx.db
    .query("poker_reactions")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .take(PURGE_BATCH);
  if (await deleteBatch(ctx, reactions)) more = true;

  const stories = await ctx.db
    .query("poker_stories")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .take(POKER_STORY_BATCH);
  for (const story of stories) {
    // Votes per story are bounded by the member count, so they are removed
    // inline before the story itself.
    for await (const point of ctx.db
      .query("poker_story_points")
      .withIndex("by_story", (q) => q.eq("storyId", story._id))) {
      await ctx.db.delete(point._id);
    }
    await ctx.db.delete(story._id);
  }
  if (stories.length === POKER_STORY_BATCH) more = true;

  return more;
}

async function purgeScribbleRoom(
  ctx: MutationCtx,
  roomId: Id<"scribble_rooms">,
): Promise<boolean> {
  let more = false;

  // scribble_room_members has no plain by_room index; a prefix query on the
  // room+seenAt index selects the same members.
  const members = await ctx.db
    .query("scribble_room_members")
    .withIndex("by_room_and_scribble_seen_at", (q) => q.eq("roomId", roomId))
    .take(PURGE_BATCH);
  if (await deleteBatch(ctx, members)) more = true;

  const messages = await ctx.db
    .query("scribble_messages")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .take(PURGE_BATCH);
  if (await deleteBatch(ctx, messages)) more = true;

  const strokes = await ctx.db
    .query("scribble_strokes")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .take(PURGE_BATCH);
  if (await deleteBatch(ctx, strokes)) more = true;

  const settings = await ctx.db
    .query("scribble_room_settings")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .take(PURGE_BATCH);
  if (await deleteBatch(ctx, settings)) more = true;

  const matches = await ctx.db
    .query("scribble_room_matches")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .take(PURGE_BATCH);
  if (await deleteBatch(ctx, matches)) more = true;

  return more;
}

async function purgeSantaRoom(
  ctx: MutationCtx,
  roomId: Id<"santa_rooms">,
): Promise<boolean> {
  let more = false;

  const members = await ctx.db
    .query("santa_room_members")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .take(PURGE_BATCH);
  if (await deleteBatch(ctx, members)) more = true;

  const wishlist = await ctx.db
    .query("santa_room_wishlist_items")
    .withIndex("by_room", (q) => q.eq("room_id", roomId))
    .take(PURGE_BATCH);
  if (await deleteBatch(ctx, wishlist)) more = true;

  const games = await ctx.db
    .query("santa_room_games")
    .withIndex("by_room", (q) => q.eq("room_id", roomId))
    .take(PURGE_BATCH);
  if (await deleteBatch(ctx, games)) more = true;

  // Chat messages hang off assignments, so an assignment stays as the anchor
  // for finding its messages until they are exhausted.
  const assignments = await ctx.db
    .query("santa_room_assignments")
    .withIndex("by_room", (q) => q.eq("room_id", roomId))
    .take(PURGE_BATCH);
  let chatRemaining = false;
  for (const assignment of assignments) {
    const messages = await ctx.db
      .query("santa_room_messages")
      .withIndex("by_assignment_and_created_at", (q) =>
        q.eq("assignment_id", assignment._id),
      )
      .take(SANTA_CHAT_BATCH);
    for (const message of messages) await ctx.db.delete(message._id);
    if (messages.length === SANTA_CHAT_BATCH) chatRemaining = true;
    else await ctx.db.delete(assignment._id);
  }
  if (chatRemaining || assignments.length === PURGE_BATCH) more = true;

  return more;
}