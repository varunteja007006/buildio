import { ConvexError, v } from "convex/values";

import { mutation, query } from "./_generated/server";
import {
  displayNameLimits,
  guestEmoji,
  guestProfileFields,
} from "./lib/guestProfile.schema";
import {
  findRoom,
  guestId,
  insertMembership,
  memberId,
  roomApp,
  roomTables,
} from "./lib/roomApp";
import { gameProfile, getUserFromToken, googleAccount } from "./utils";

function validateDisplayName(value: string, app: typeof roomApp.type) {
  const name = value.trim();
  const limit = displayNameLimits[app];
  if (!name || name.length > limit) {
    throw new ConvexError(`Enter a display name up to ${limit} characters.`);
  }
  return name;
}

export const createUser = mutation({
  args: {
    app: roomApp,
    name: v.string(),
    roomCode: v.optional(v.string()),
    role: guestProfileFields.role,
  },
  returns: v.object({
    success: v.boolean(),
    message: v.string(),
    token: v.string(),
    userId: guestId,
    teamId: v.optional(memberId),
  }),

  handler: async (ctx, args) => {
    const name = validateDisplayName(args.name, args.app);
    const token = globalThis.crypto.randomUUID();
    const now = Date.now();
    const tables = roomTables[args.app];
    const userId = await ctx.db.insert(tables.guests, {
      username: name,
      user_token: token,
      created_at: now,
      last_active: now,
      ...(args.role ? { role: args.role } : {}),
    });

    let message = "User created successfully";
    let teamId: typeof memberId.type | undefined;

    if (args.roomCode && args.app !== "scribble") {
      const room = await findRoom(ctx, args.app, args.roomCode);
      if (room) {
        teamId = await insertMembership(ctx, args.app, room._id, userId, now);
        message = "User created and joined room successfully";
      } else {
        message =
          "User created successfully, but room not found. Please join the room separately.";
      }
    }

    return {
      success: true,
      message,
      token,
      userId,
      teamId,
    };
  },
});

export const getUserByToken = query({
  args: {
    app: roomApp,
    token: v.string(),
  },
  returns: v.union(
    v.object({
      id: guestId,
      username: v.string(),
      emoji: guestProfileFields.emoji,
      role: guestProfileFields.role,
      success: v.literal(true),
      message: v.string(),
      isFound: v.literal(true),
    }),
    v.object({
      success: v.literal(false),
      message: v.string(),
      isFound: v.literal(false),
    }),
  ),

  handler: async (ctx, args) => {
    const user = await getUserFromToken(
      ctx,
      roomTables[args.app].guests,
      args.token,
    );
    return user;
  },
});

export const setProfileEmoji = mutation({
  args: {
    app: roomApp,
    token: v.string(),
    emoji: guestEmoji,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getUserFromToken(
      ctx,
      roomTables[args.app].guests,
      args.token,
    );
    if (!user.success || !user.id) {
      throw new Error("User not found");
    }

    await ctx.db.patch(user.id, { emoji: args.emoji });
    return null;
  },
});

export const renameUser = mutation({
  args: { app: roomApp, token: v.string(), name: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getUserFromToken(
      ctx,
      roomTables[args.app].guests,
      args.token,
    );
    if (!user.success) {
      throw new ConvexError("Your guest session has expired.");
    }

    if (args.name.trim() !== user.username) {
      await ctx.db.patch(user.id, {
        username: validateDisplayName(args.name, args.app),
      });
    }
    return null;
  },
});

export const setUserRole = mutation({
  args: {
    app: roomApp,
    token: v.string(),
    // Optional so passing undefined (or omitting) clears the role.
    role: guestProfileFields.role,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await getUserFromToken(
      ctx,
      roomTables[args.app].guests,
      args.token,
    );
    if (!user.success || !user.id) {
      throw new Error("User not found");
    }

    await ctx.db.patch(user.id, { role: args.role });
    return null;
  },
});

export const ensureGoogleProfile = mutation({
  args: { app: v.union(v.literal("poker"), v.literal("scribble")) },
  returns: v.null(),
  handler: async (ctx, { app }) => {
    const account = await googleAccount(ctx);
    if (!account) throw new ConvexError("Sign in with Google to continue.");
    const table = roomTables[app].guests;
    if (!(await gameProfile(ctx, table, account._id))) {
      const now = Date.now();
      await ctx.db.insert(table, {
        accountId: account._id,
        username: account.username,
        user_token: crypto.randomUUID(),
        created_at: now,
        last_active: now,
      });
    }
    return null;
  },
});
