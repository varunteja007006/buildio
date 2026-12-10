import {
  paginationOptsValidator,
  paginationResultValidator,
} from "convex/server";
import { ConvexError, v } from "convex/values";

import { query } from "./_generated/server";
import { getUserFromToken } from "./utils";

export const listForSwitcher = query({
  args: {
    userToken: v.string(),
    search: v.string(),
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(
    v.object({
      _id: v.id("santa_rooms"),
      room_name: v.string(),
      room_code: v.string(),
    }),
  ),
  handler: async (ctx, args) => {
    const user = await getUserFromToken(ctx, "santa_guests", args.userToken);
    if (!user.success) throw new ConvexError("Sign in to view your rooms.");
    if (args.search.length > 120) throw new ConvexError("Search is too long.");

    const memberships = await ctx.db
      .query("santa_room_members")
      .withIndex("by_user_and_created_at", (q) => q.eq("userId", user.id))
      .order("desc")
      .paginate({
        ...args.paginationOpts,
        numItems: Math.max(1, Math.min(10, args.paginationOpts.numItems)),
      });
    const rooms = await Promise.all(
      memberships.page.map((membership) => ctx.db.get(membership.roomId)),
    );
    const search = args.search.trim().toLowerCase();
    return {
      ...memberships,
      // Search each bounded membership page; the client continues through empty pages.
      page: rooms.flatMap((room) =>
        room &&
        `${room.room_name} ${room.room_code}`.toLowerCase().includes(search)
          ? [
              {
                _id: room._id,
                room_name: room.room_name,
                room_code: room.room_code,
              },
            ]
          : [],
      ),
    };
  },
});
