import { getDocumentSize } from "convex/values";

import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

type GuestId = Id<"santa_guests">;
type MergeDocument = Doc<
  | "santa_rooms"
  | "santa_room_members"
  | "santa_room_games"
  | "santa_room_assignments"
  | "santa_room_wishlist_items"
>;

// Leave room for indexes, auth lookups, and write amplification. Stop while
// iterating so a legacy wishlist with large image URLs cannot exhaust the read budget.
export class SantaMergeTooLarge extends Error {}

export class SantaMergeBudget {
  private rows = 0;
  private bytes = 0;

  read<Row extends MergeDocument>(row: Row) {
    this.rows++;
    this.bytes += getDocumentSize(row);
    if (this.rows > 2000 || this.bytes > 2 * 1024 * 1024) {
      throw new SantaMergeTooLarge();
    }
    return row;
  }

  async list<Row extends MergeDocument>(query: AsyncIterable<Row>) {
    const rows: Row[] = [];
    for await (const row of query) rows.push(this.read(row));
    return rows;
  }
}

function references({ db }: QueryCtx, userId: GuestId) {
  return {
    owned: db
      .query("santa_rooms")
      .withIndex("by_owner_and_created_at", (q) => q.eq("ownerId", userId)),
    hosted: db
      .query("santa_rooms")
      .withIndex("by_host", (q) => q.eq("santaHostId", userId)),
    memberships: db
      .query("santa_room_members")
      .withIndex("by_user_and_created_at", (q) => q.eq("userId", userId)),
    wishes: db
      .query("santa_room_wishlist_items")
      .withIndex("by_owner", (q) => q.eq("owner_user_id", userId)),
    asSanta: db
      .query("santa_room_assignments")
      .withIndex("by_santa", (q) => q.eq("santa_user_id", userId)),
    asRecipient: db
      .query("santa_room_assignments")
      .withIndex("by_recipient", (q) => q.eq("recipient_user_id", userId)),
  };
}

export async function hasSantaContent(ctx: QueryCtx, userId: GuestId) {
  for (const query of Object.values(references(ctx, userId))) {
    if (await query.first()) return true;
  }
  return false;
}

export async function loadSantaMergeData(
  ctx: QueryCtx,
  sourceId: GuestId,
  budget: SantaMergeBudget,
) {
  const refs = references(ctx, sourceId);
  const owned = await budget.list(refs.owned);
  const hosted = await budget.list(refs.hosted);
  const memberships = await budget.list(refs.memberships);
  const wishes = await budget.list(refs.wishes);
  const assignments = [
    ...(await budget.list(refs.asSanta)),
    ...(await budget.list(refs.asRecipient)),
  ];
  const rooms = new Map([...owned, ...hosted].map((room) => [room._id, room]));
  const roomIds = new Set([
    ...rooms.keys(),
    ...memberships.map((row) => row.roomId),
    ...wishes.map((row) => row.room_id),
    ...assignments.map((row) => row.room_id),
  ]);
  if (roomIds.size > 150) throw new SantaMergeTooLarge();

  for (const id of roomIds) {
    if (rooms.has(id)) continue;
    const room = await ctx.db.get(id);
    if (room) rooms.set(id, budget.read(room));
  }
  return {
    rooms,
    missingRoom: rooms.size !== roomIds.size,
    memberships,
    wishes,
    assignments: [
      ...new Map(assignments.map((row) => [row._id, row])).values(),
    ],
  };
}
