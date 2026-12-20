import assert from "node:assert/strict";
import test from "node:test";

import { getFunctionName } from "convex/server";

import { deleteInactiveRooms } from "../../../packages/games-convex-backend/convex/housieRetention.ts";

const WEEK = 7 * 24 * 60 * 60 * 1000;
const NOW = 10 * WEEK;

function context(entries) {
  const rooms = new Map(entries.map((room) => [room._id, room]));
  const scheduled = [];
  const db = {
    query(table) {
      assert.equal(table, "housie_rooms");
      return {
        withIndex(index, range) {
          assert.equal(index, "by_lastActivityAt");
          const cutoff = range({
            lte(field, value) {
              assert.equal(field, "lastActivityAt");
              return value;
            },
          });
          return {
            async take(limit) {
              assert.equal(limit, 100);
              return [...rooms.values()]
                .filter((room) => (room.lastActivityAt ?? -Infinity) <= cutoff)
                .slice(0, limit);
            },
          };
        },
      };
    },
    async patch(id, fields) {
      Object.assign(rooms.get(id), fields);
    },
    async delete(id) {
      rooms.delete(id);
    },
    system: {
      async get(table, jobId) {
        assert.equal(table, "_scheduled_functions");
        return { state: { kind: jobId } };
      },
    },
  };
  const scheduler = {
    async runAfter(delay, fn, args) {
      scheduled.push([delay, getFunctionName(fn), args]);
    },
  };
  return { rooms, scheduled, ctx: { db, scheduler } };
}

test("cleanup gives legacy rooms seven days and preserves recent rooms and pending draws", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const { rooms, ctx } = context([
    { _id: "legacy" },
    { _id: "recent", lastActivityAt: NOW - WEEK + 1 },
    { _id: "expired", lastActivityAt: NOW - WEEK },
    { _id: "pending", lastActivityAt: 0, autopilot: { jobId: "pending" } },
    { _id: "drawing", lastActivityAt: 0, autopilot: { jobId: "inProgress" } },
    { _id: "failed", lastActivityAt: 0, autopilot: { jobId: "failed" } },
  ]);
  await deleteInactiveRooms._handler(ctx, {});
  assert.deepEqual(
    [...rooms.keys()],
    ["legacy", "recent", "pending", "drawing"],
  );
  assert.equal(rooms.get("legacy").lastActivityAt, NOW);
  t.mock.timers.tick(WEEK - 1);
  await deleteInactiveRooms._handler(ctx, {});
  assert.ok(rooms.has("legacy"));
  t.mock.timers.tick(1);
  await deleteInactiveRooms._handler(ctx, {});
  assert.deepEqual([...rooms.keys()], ["pending", "drawing"]);
});

test("cleanup processes a bounded room batch and schedules the remainder", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const { rooms, scheduled, ctx } = context(
    Array.from({ length: 101 }, (_, i) => ({ _id: i, lastActivityAt: 0 })),
  );
  await deleteInactiveRooms._handler(ctx, {});
  assert.equal(rooms.size, 1);
  assert.deepEqual(scheduled, [[0, "housieRetention:deleteInactiveRooms", {}]]);
  await deleteInactiveRooms._handler(ctx, {});
  assert.equal(rooms.size, 0);
  assert.equal(scheduled.length, 1);
});
