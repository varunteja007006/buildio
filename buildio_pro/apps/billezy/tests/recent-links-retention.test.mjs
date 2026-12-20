import assert from "node:assert/strict";
import test from "node:test";

import { pruneMissingBillLinks } from "../../../packages/games-convex-backend/convex/lib/billRetention.ts";

test("only orphaned synced links are removed, even across page boundaries", async () => {
  const rows = Array.from({ length: 103 }, (_, id) => ({
    _id: id,
    groupId: id < 99 ? "active" : id < 102 ? "gone" : "other",
  }));
  const lookups = [];
  const deleted = [];
  const ctx = {
    db: {
      query(table) {
        assert.equal(table, "bill_recents");
        return {
          withIndex(index) {
            assert.equal(index, "by_group");
            return {
              async paginate({ cursor, numItems }) {
                assert.equal(numItems, 100);
                const page = rows
                  .filter((row) => cursor === null || row._id > Number(cursor))
                  .slice(0, numItems);
                return {
                  page,
                  isDone: page.length < numItems,
                  continueCursor: String(page.at(-1)?._id),
                };
              },
            };
          },
        };
      },
      async get(id) {
        lookups.push(id);
        return id === "gone" ? null : { _id: id };
      },
      async delete(id) {
        deleted.push(id);
        rows.splice(
          rows.findIndex((row) => row._id === id),
          1,
        );
      },
    },
  };
  const cursor = await pruneMissingBillLinks(ctx, null);
  assert.equal(cursor, "99");
  assert.deepEqual(lookups, ["active", "gone"]);
  assert.equal(await pruneMissingBillLinks(ctx, cursor), null);
  assert.deepEqual(lookups, ["active", "gone", "gone", "other"]);
  await pruneMissingBillLinks(ctx, null);
  assert.deepEqual(deleted, [99, 100, 101]);
});
