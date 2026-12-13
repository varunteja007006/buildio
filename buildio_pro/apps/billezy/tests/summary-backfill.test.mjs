import assert from "node:assert/strict";
import test from "node:test";

import "./convex-test-loader.mjs";

const { build, ensure, updateBillSummary } = await import("../../../packages/games-convex-backend/convex/billSummary.ts");

function fixture() {
  const group = { _id: "group" };
  const scheduled = [];
  const expenses = Array.from({ length: 235 }, (_, i) => ({ groupId: "group", payer_id: "a", participant_ids: ["b", "a"], amount_cents: i + 1 }));
  expenses.push({ ...expenses[0], deleted_at: 42, amount_cents: 999999 });
  const payments = [{ groupId: "group", from_id: "b", to_id: "a", amount_cents: 123 }, { groupId: "group", from_id: "b", to_id: "a", amount_cents: 9999, voided_at: 42 }];
  const ctx = {
    db: {
      get: async () => globalThis.structuredClone(group),
      patch: async (_id, patch) => Object.assign(group, globalThis.structuredClone(patch)),
      query: (table) => ({ withIndex: (_index, range) => {
        const conditions = [];
        const q = { eq: (field, value) => { conditions.push([field, value]); return q; } };
        range(q);
        const records = (table === "bill_expenses" ? expenses : payments).filter((record) => conditions.every(([field, value]) => record[field] === value));
        return { paginate: async ({ cursor, numItems }) => {
          assert.ok(numItems <= 100);
          const offset = Number(cursor ?? 0);
          return { page: globalThis.structuredClone(records.slice(offset, offset + numItems)), continueCursor: String(offset + numItems), isDone: offset + numItems >= records.length };
        } };
      } }),
    },
    scheduler: { runAfter: async (_delay, _function, args) => scheduled.push(globalThis.structuredClone(args)) },
  };
  const run = async () => {
    let batches = 0;
    while (scheduled.length) { assert.ok(++batches < 20); await build._handler(ctx, scheduled.shift()); }
  };
  return { group, scheduled, ctx, expenses, run };
}

test("legacy summary backfill is bounded, idempotent and hides partial totals", async () => {
  const { group, scheduled, ctx, run } = fixture();
  await ensure._handler(ctx, { groupId: "group" });
  await ensure._handler(ctx, { groupId: "group" });
  assert.equal(scheduled.length, 1);
  await build._handler(ctx, scheduled.shift());
  assert.equal(group.summary, undefined);
  await run();
  assert.equal(group.summary.expenseCount, 235);
  assert.equal(group.summary.totalCents, 235 * 236 / 2);
  assert.equal(group.summary.paymentCount, 1);
  assert.equal(group.summary_building, false);
  await ensure._handler(ctx, { groupId: "group" });
  assert.equal(scheduled.length, 0);
});

test("a concurrent ledger write restarts the scan and never publishes stale totals", async () => {
  const { group, scheduled, ctx, expenses, run } = fixture();
  await ensure._handler(ctx, { groupId: "group" });
  await build._handler(ctx, scheduled.shift());
  expenses[0].deleted_at = 42;
  await updateBillSummary(ctx, "group", () => assert.fail("partial summary must not be changed"));
  await run();
  assert.equal(group.summary.expenseCount, 234);
  assert.equal(group.summary.totalCents, 235 * 236 / 2 - 1);
});

test("an invalid legacy ledger reports a recoverable error", async () => {
  const { group, scheduled, ctx, expenses, run } = fixture();
  expenses[0].participant_ids = [];
  await ensure._handler(ctx, { groupId: "group" });
  await run();
  assert.equal(group.summary, undefined);
  assert.equal(group.summary_building, false);
  assert.match(group.summary_error, /could not be prepared/);
  expenses[0].participant_ids = ["a"];
  await ensure._handler(ctx, { groupId: "group" });
  assert.equal(scheduled.length, 1);
  await run();
  assert.equal(group.summary_error, undefined);
  assert.equal(group.summary.expenseCount, 235);
});
