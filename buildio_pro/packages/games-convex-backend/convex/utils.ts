import { getAuthUserId } from "@convex-dev/auth/server";

import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import type { roomTables, RoomApp } from "./lib/roomApp";

export async function isRoomMember(
  ctx: QueryCtx,
  roomId: Id<"poker_rooms">,
  userId: Id<"poker_guests">,
) {
  const membership = await ctx.db
    .query("poker_room_members")
    .withIndex("by_room_and_user", (q) =>
      q.eq("roomId", roomId).eq("userId", userId),
    )
    .first();
  return membership !== null;
}

// Convex Auth already uses santa_guests as its users table. Other games
// link independent profiles to that account without sharing room memberships.
export async function googleAccount(ctx: QueryCtx) {
  const id = await getAuthUserId<"santa_guests">(ctx);
  const account = id && (await ctx.db.get(id));
  return account?.authProvider === "google" ? account : null;
}

export function gameProfile(
  ctx: QueryCtx,
  table: "poker_guests" | "scribble_guests",
  accountId: Id<"santa_guests">,
) {
  return ctx.db
    .query(table)
    .withIndex("by_accountId", (q) => q.eq("accountId", accountId))
    .unique();
}

type GuestTable = (typeof roomTables)[RoomApp]["guests"];

async function resolveProfile(ctx: QueryCtx, table: GuestTable, token: string) {
  // Secret Santa always prefers its session. The other games keep supporting
  // explicit guest tokens and request the account profile with a sentinel.
  if (table === "santa_guests" || token === "convex-auth") {
    const accountId = await getAuthUserId<"santa_guests">(ctx);
    if (accountId) {
      return table === "santa_guests"
        ? ctx.db.get(accountId)
        : gameProfile(ctx, table, accountId);
    }
    if (token === "convex-auth") return null;
  }

  const guest = await ctx.db
    .query(table)
    .withIndex("by_user_token", (q) => q.eq("user_token", token))
    .unique();
  if (
    guest &&
    ("authProvider" in guest || "accountId" in guest || "mergedInto" in guest)
  )
    return null;
  return guest;
}

export async function getUserFromToken<Table extends GuestTable>(
  ctx: QueryCtx,
  table: Table,
  token: string,
) {
  const user = await resolveProfile(ctx, table, token);
  if (!user || "mergedInto" in user) {
    return {
      success: false as const,
      message: "User not found.",
      isFound: false as const,
    };
  }
  return {
    success: true as const,
    id: user._id as Id<Table>,
    username: user.username,
    emoji: user.emoji,
    role: user.role,
    message: "User found.",
    isFound: true as const,
  };
}
