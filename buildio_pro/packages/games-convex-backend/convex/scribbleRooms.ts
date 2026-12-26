import { ConvexError, v } from "convex/values";

import type { Doc } from "./_generated/dataModel";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { getDrawer, getMatch, revealTurn } from "./lib/scribbleMatch";
import {
  findScribbleRoom,
  getMembership,
  getRecentMembers,
  isPresent,
  KICKED_FROM_ROOM_MESSAGE,
  MAX_ROOM_PLAYERS,
  reassignAbsentScribbleHost,
  requireScribbleHost,
  requireScribbleMember,
} from "./lib/scribbleRoom";
import { presence } from "./presence";
import { getUserFromToken } from "./utils";

const roomArgs = { roomCode: v.string(), userToken: v.string() };

async function checkCapacity(
  ctx: MutationCtx,
  room: Doc<"scribble_rooms">,
  membership: Doc<"scribble_room_members"> | null,
  now: number,
) {
  if (isPresent(membership?.scribbleSeenAt, now)) return;
  const members = await getRecentMembers(ctx, room._id);
  if (
    members.length === MAX_ROOM_PLAYERS &&
    isPresent(members[members.length - 1]?.scribbleSeenAt, now)
  ) {
    throw new ConvexError(
      `This room is full (${MAX_ROOM_PLAYERS} guests online).`,
    );
  }
}

export const enter = mutation({
  args: roomArgs,
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getUserFromToken(ctx, "scribble_guests", args.userToken);
    if (!user.success)
      throw new ConvexError("Choose a display name to continue.");
    const room = await findScribbleRoom(ctx, args.roomCode);
    if (!room)
      throw new ConvexError("Scribble room not found. Check the room code.");

    const membership = await getMembership(ctx, room._id, user.id);
    if (membership?.kickedAt !== undefined) {
      throw new ConvexError(KICKED_FROM_ROOM_MESSAGE);
    }
    const now = Date.now();
    await checkCapacity(ctx, room, membership, now);
    if (membership) {
      await ctx.db.patch(membership._id, { scribbleSeenAt: now });
    } else {
      await ctx.db.insert("scribble_room_members", {
        roomId: room._id,
        userId: user.id,
        created_at: now,
        scribbleSeenAt: now,
      });
    }
    await reassignAbsentScribbleHost(ctx, room, user.id, now);
    return null;
  },
});

export const heartbeat = mutation({
  args: roomArgs,
  returns: v.null(),
  handler: async (ctx, args) => {
    const { member, room } = await requireScribbleMember(ctx, args);
    const now = Date.now();
    if (now - (member.scribbleSeenAt ?? 0) < 5000) return null;
    await checkCapacity(ctx, room, member, now);
    await ctx.db.patch(member._id, { scribbleSeenAt: now });
    await reassignAbsentScribbleHost(ctx, room, member.userId, now);
    return null;
  },
});

export const transferHost = mutation({
  args: { ...roomArgs, targetUserId: v.id("scribble_guests") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room, user } = await requireScribbleHost(ctx, args);
    if (user.id === args.targetUserId) return null;
    const recipient = await getMembership(ctx, room._id, args.targetUserId);
    if (!isPresent(recipient?.scribbleSeenAt, Date.now())) {
      throw new ConvexError("Choose a guest who is online in this room.");
    }
    await ctx.db.patch("scribble_rooms", room._id, {
      scribbleHostId: args.targetUserId,
    });
    return null;
  },
});

// One shared removal path for kicks and self-leaves. Presence sessions are
// purged so the guest vanishes from presence-driven lists at once. Kicks keep
// the membership row with a kickedAt stamp so the same guest profile cannot
// rejoin; self-leaves delete the row so the guest may return with the room
// code. An active game loses the guest gracefully: a forfeited drawing turn
// ends exactly like a timer expiry, and the scheduled turn advance already
// skips guests who are no longer present (finishing the match under two).
async function removeScribbleParticipant(
  ctx: MutationCtx,
  room: Doc<"scribble_rooms">,
  membership: Doc<"scribble_room_members">,
  kicked: boolean,
) {
  if (kicked) {
    await ctx.db.patch(membership._id, {
      kickedAt: Date.now(),
      scribbleSeenAt: 0,
    });
  } else {
    await ctx.db.delete(membership._id);
  }
  await presence.removeRoomUser(ctx, room._id, membership.userId);
  const match = await getMatch(ctx, room._id);
  if (
    match &&
    match.phase === "drawing" &&
    getDrawer(match).id === membership.userId
  ) {
    await revealTurn(ctx, match);
  }
}

// Host-only removal of a participant. A kicked guest cannot rejoin the room
// with the same profile, so the removal sticks even while their client is
// still open (it drops to the "removed from this room" status screen).
export const kickPlayer = mutation({
  args: { ...roomArgs, targetUserId: v.id("scribble_guests") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room, user } = await requireScribbleHost(ctx, args);
    if (user.id === args.targetUserId) {
      throw new ConvexError("You can't kick yourself.");
    }
    if (room.ownerId === args.targetUserId) {
      throw new ConvexError("The room owner can't be kicked.");
    }
    const membership = await getMembership(ctx, room._id, args.targetUserId);
    if (!membership || membership.kickedAt !== undefined) {
      throw new ConvexError("That guest is not in this room.");
    }
    await removeScribbleParticipant(ctx, room, membership, true);
    return null;
  },
});

export const leaveRoom = mutation({
  args: roomArgs,
  returns: v.null(),
  handler: async (ctx, args) => {
    const { room, member, isHost } = await requireScribbleMember(ctx, args);
    // The host keeps the room alive for everyone else: they hand over the
    // host role or delete the room instead. Guests may leave and rejoin
    // freely.
    if (isHost) {
      throw new ConvexError(
        "Hosts can't leave. Delete the room or pass the host role first.",
      );
    }
    await removeScribbleParticipant(ctx, room, member, false);
    return null;
  },
});

export const recentRooms = query({
  args: { userToken: v.string() },
  returns: v.array(v.object({ code: v.string(), name: v.string() })),
  handler: async (ctx, args) => {
    const user = await getUserFromToken(ctx, "scribble_guests", args.userToken);
    if (!user.success) return [];
    const memberships = await ctx.db
      .query("scribble_room_members")
      .withIndex("by_user_and_created_at", (q) => q.eq("userId", user.id))
      .order("desc")
      .take(50);
    const rooms = await Promise.all(
      memberships.map(async (membership) => {
        const room = await ctx.db.get(membership.roomId);
        if (!room) return null;
        return { code: room.room_code, name: room.room_name };
      }),
    );
    return rooms.filter((room) => room !== null);
  },
});
