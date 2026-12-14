import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { v } from "convex/values";

import type { Id } from "./_generated/dataModel";
import { query, type QueryCtx } from "./_generated/server";
import {
  getMembership,
  publicWishItem,
  requireRoomMember,
  wishlistByOwner,
  wishlistItem,
  wishlistRecipient,
} from "./secretSanta";

const args = {
  roomCode: v.string(),
  userToken: v.string(),
  paginationOpts: paginationOptsValidator,
};
const returns = paginationResultValidator(wishlistItem);

async function wishlistPage(
  ctx: QueryCtx,
  roomId: Id<"santa_rooms">,
  ownerId: Id<"santa_guests">,
  opts: typeof paginationOptsValidator.type,
) {
  const result = await wishlistByOwner(ctx, roomId, ownerId).paginate({
    ...opts,
    numItems: Number.isFinite(opts.numItems)
      ? Math.max(1, Math.min(20, Math.floor(opts.numItems)))
      : 20,
    maximumBytesRead: 2 * 1024 * 1024,
  });
  return { ...result, page: result.page.map(publicWishItem) };
}

export const mine = query({
  args,
  returns,
  handler: async (ctx, { roomCode, userToken, paginationOpts }) => {
    const { room, userId } = await requireRoomMember(ctx, roomCode, userToken);
    return wishlistPage(ctx, room._id, userId, paginationOpts);
  },
});

export const participant = query({
  args: { ...args, targetUserId: v.id("santa_guests") },
  returns,
  handler: async (
    ctx,
    { roomCode, userToken, targetUserId, paginationOpts },
  ) => {
    const { room } = await requireRoomMember(ctx, roomCode, userToken);
    if (!(await getMembership(ctx, room._id, targetUserId))) {
      return { page: [], isDone: true, continueCursor: "" };
    }
    return wishlistPage(ctx, room._id, targetUserId, paginationOpts);
  },
});

export const recipient = query({
  args,
  returns,
  handler: async (ctx, { roomCode, userToken, paginationOpts }) => {
    const { room, userId } = await requireRoomMember(ctx, roomCode, userToken);
    const recipientId = await wishlistRecipient(ctx, room._id, userId);
    return wishlistPage(ctx, room._id, recipientId, paginationOpts);
  },
});
