import assert from "node:assert/strict";

import { getFunctionName } from "convex/server";

import { SANTA_RETENTION_MS } from "../convex/lib/santaRetention.ts";
import { deleteAssignmentChat, sweep } from "../convex/santaRetention.ts";

const day = 24 * 60 * 60 * 1000;
const cutoff = Date.parse("2026-12-15T00:00:00Z") - SANTA_RETENTION_MS;
const old = cutoff - day;
const recent = cutoff + day;

function fixture(rooms) {
  const scheduled = [];
  const rows = new Map();
  function insert(table, _id, fields) {
    rows.set(_id, { _id, _creationTime: rows.size + 1, table, ...fields });
  }
  for (const [id, fields] of Object.entries(rooms)) {
    const {
      game = {},
      hasRoom = true,
      messageTime = old,
      memberTime = old,
      wishTime = old,
      ...room
    } = fields;
    if (hasRoom) insert("santa_rooms", id, { created_at: old, ...room });
    if (game) {
      insert("santa_room_games", `${id}-game`, {
        room_id: id,
        status: "drawn",
        created_at: old,
        drawn_at: old,
        ...game,
      });
    }
    for (const [table, suffix, fields] of [
      ["santa_guests", "guest", {}],
      ["santa_room_members", "member", { roomId: id, created_at: memberTime }],
      [
        "santa_room_wishlist_items",
        "wish",
        { room_id: id, created_at: wishTime },
      ],
      [
        "santa_room_assignments",
        "assignment",
        { room_id: id, santa_user_id: `${id}-guest`, created_at: old },
      ],
      [
        "santa_room_messages",
        "message",
        { assignment_id: `${id}-assignment`, created_at: messageTime },
      ],
    ]) {
      insert(table, `${id}-${suffix}`, fields);
    }
  }
  const ctx = {
    auth: { getUserIdentity: async () => null },
    db: {
      get: async (id) => rows.get(id) ?? null,
      delete: async (id) => rows.delete(id),
      patch: async (id, fields) => Object.assign(rows.get(id), fields),
      system: {
        get: async (_, id) =>
          id === "live-job" ? { state: { kind: "pending" } } : null,
      },
      query: (table) => ({
        withIndex(index, apply) {
          const conditions = [];
          const range = {
            eq(field, value) {
              conditions.push((row) => row[field] === value);
              return range;
            },
            gt(field, value) {
              conditions.push((row) => row[field] > value);
              return range;
            },
            lte(field, value) {
              conditions.push((row) => row[field] <= value);
              return range;
            },
          };
          apply?.(range);
          let direction = 1;
          const matching = () =>
            Array.from(rows.values())
              .filter(
                (row) =>
                  row.table === table &&
                  conditions.every((condition) => condition(row)),
              )
              .sort(
                (a, b) =>
                  direction *
                  ((index === "by_created_at"
                    ? a.created_at - b.created_at
                    : 0) || a._creationTime - b._creationTime),
              );
          const query = {
            order(order) {
              direction = order === "desc" ? -1 : 1;
              return query;
            },
            first: async () => matching()[0] ?? null,
            unique: async () => matching()[0] ?? null,
            take: async (limit) => matching().slice(0, limit),
            paginate: async ({ cursor, numItems }) => {
              const remaining = matching().filter((row) => {
                if (!cursor) return true;
                const [createdAt, creationTime] = JSON.parse(cursor);
                const comparison =
                  (index === "by_created_at"
                    ? row.created_at - createdAt
                    : 0) || row._creationTime - creationTime;
                return direction * comparison > 0;
              });
              const page = remaining.slice(0, numItems);
              const last = page.at(-1);
              return {
                page,
                isDone: remaining.length <= numItems,
                continueCursor: last
                  ? JSON.stringify([last.created_at, last._creationTime])
                  : "",
              };
            },
          };
          return query;
        },
      }),
    },
    scheduler: {
      runAfter: async (_, reference, args) => {
        scheduled.push({ name: getFunctionName(reference), args });
      },
    },
  };
  async function runSweep() {
    await sweep._handler(ctx, { cutoff });
    while (scheduled.length) {
      const { name, args } = scheduled.shift();
      if (name === "santaRetention:sweep") {
        await sweep._handler(ctx, args);
      } else {
        assert.equal(name, "santaRetention:deleteAssignmentChat");
        await deleteAssignmentChat._handler(ctx, args);
      }
    }
  }
  return { ctx, insert, rows, scheduled, runSweep };
}

export { cutoff, fixture, old, recent };
