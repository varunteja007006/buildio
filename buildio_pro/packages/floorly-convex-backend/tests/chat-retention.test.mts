import assert from "node:assert/strict";
import test from "node:test";

import { getFunctionName } from "convex/server";

import { deleteExpiredMessages } from "../convex/chatRetention.ts";

test("daily chat cleanup uses the creation-time index and leaves recent messages", async (t) => {
  const week = 7 * 24 * 60 * 60 * 1000;
  const now = 10 * week;
  t.mock.timers.enable({ apis: ["Date"], now });
  const messages = Array.from({ length: 103 }, (_, id) => ({
    _id: id,
    _creationTime: now - week - 101 + id,
  }));
  const scheduled: unknown[] = [];
  const db = {
    query(table: string) {
      assert.equal(table, "messages");
      return {
        withIndex(index: string, range: (query: object) => number) {
          assert.equal(index, "by_creation_time");
          const cutoff = range({
            lt(field: string, value: number) {
              assert.equal(field, "_creationTime");
              assert.equal(value, now - week);
              return value;
            },
          });
          return {
            async take(limit: number) {
              assert.equal(limit, 100);
              return messages
                .filter((message) => message._creationTime < cutoff)
                .slice(0, limit);
            },
          };
        },
      };
    },
    async delete(table: string, id: number) {
      assert.equal(table, "messages");
      messages.splice(
        messages.findIndex((message) => message._id === id),
        1,
      );
    },
  };
  const scheduler = {
    async runAfter(
      delay: number,
      fn: Parameters<typeof getFunctionName>[0],
      args: object,
    ) {
      scheduled.push([delay, getFunctionName(fn), args]);
    },
  };
  await deleteExpiredMessages._handler({ db, scheduler }, {});
  assert.deepEqual(
    messages.map(({ _id }) => _id),
    [100, 101, 102],
  );
  assert.deepEqual(scheduled, [[0, "chatRetention:deleteExpiredMessages", {}]]);
  await deleteExpiredMessages._handler({ db, scheduler }, {});
  assert.deepEqual(
    messages.map(({ _id }) => _id),
    [101, 102],
  );
  assert.equal(scheduled.length, 1);
});
