import { v } from "convex/values";

import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import type { loadSantaMergeData, SantaMergeBudget } from "./santaMergeData";

export const blockerReason = v.union(
  v.literal("drawnOverlap"),
  v.literal("scheduledRoster"),
  v.literal("inconsistent"),
);

type GuestId = Id<"santa_guests">;
type Member = Doc<"santa_room_members">;
type Assignment = Doc<"santa_room_assignments">;

function validDraw(
  members: GuestId[],
  assignments: Assignment[],
  resolve: (id: GuestId) => GuestId,
) {
  const roster = new Set(members.map(resolve));
  const santas = new Set<GuestId>();
  const recipients = new Set<GuestId>();
  if (roster.size !== members.length || assignments.length < 2) return false;

  for (const row of assignments) {
    const santa = resolve(row.santa_user_id);
    const recipient = resolve(row.recipient_user_id);
    if (
      santa === recipient ||
      !roster.has(santa) ||
      !roster.has(recipient) ||
      santas.has(santa) ||
      recipients.has(recipient)
    )
      return false;
    santas.add(santa);
    recipients.add(recipient);
  }
  // Late joiners can be pending, but every assigned player must give and receive.
  return [...santas].every((id) => recipients.has(id));
}

export async function inspectMergeRooms(
  ctx: QueryCtx,
  data: Awaited<ReturnType<typeof loadSantaMergeData>>,
  source: GuestId,
  destination: GuestId,
  budget: SantaMergeBudget,
) {
  const { db } = ctx;
  const blockers: {
    roomName: string;
    roomCode: string;
    reason: typeof blockerReason.type;
  }[] = [];
  const duplicates = new Map<Id<"santa_room_members">, Member>();
  const sourceRooms = new Map(data.memberships.map((row) => [row.roomId, row]));
  const assignedRooms = new Set(data.assignments.map((row) => row.room_id));

  for (const [roomId, room] of data.rooms) {
    const member = sourceRooms.get(roomId);
    if (!member && !assignedRooms.has(roomId)) continue;
    const games = await db
      .query("santa_room_games")
      .withIndex("by_room", (q) => q.eq("room_id", roomId))
      .take(2);
    const [game] = games.map((row) => budget.read(row));
    const targets = await db
      .query("santa_room_members")
      .withIndex("by_room_and_user", (q) =>
        q.eq("roomId", roomId).eq("userId", destination),
      )
      .take(2);
    const [target] = targets.map((row) => budget.read(row));
    const addBlocker = (reason: typeof blockerReason.type) =>
      blockers.push({
        roomName: room.room_name,
        roomCode: room.room_code,
        reason,
      });

    if (games.length > 1 || targets.length > 1) {
      addBlocker("inconsistent");
      continue;
    }
    if (member && target) {
      if (game?.status === "drawn") {
        addBlocker("drawnOverlap");
        continue;
      }
      if (game?.drawSchedule) {
        const roster = await db
          .query("santa_room_members")
          .withIndex("by_room", (q) => q.eq("roomId", roomId))
          .take(3);
        if (new Set(roster.map((row) => budget.read(row).userId)).size < 3) {
          addBlocker("scheduledRoster");
          continue;
        }
      }
      duplicates.set(member._id, target);
    }

    if (game?.status !== "drawn") {
      if (assignedRooms.has(roomId)) addBlocker("inconsistent");
      continue;
    }
    const assignments = await budget.list(
      db
        .query("santa_room_assignments")
        .withIndex("by_room", (q) => q.eq("room_id", roomId)),
    );
    const members = await budget.list(
      db
        .query("santa_room_members")
        .withIndex("by_room", (q) => q.eq("roomId", roomId)),
    );
    const ids = members.map((row) => row.userId);
    if (
      !validDraw(ids, assignments, (id) => id) ||
      !validDraw(ids, assignments, (id) => (id === source ? destination : id))
    ) {
      addBlocker("inconsistent");
    }
  }

  return { blockers, duplicates };
}
