import assert from "node:assert/strict";
import test from "node:test";

import "./convex-test-loader.mjs";

const {
  applyBillCurrencyChange,
  convertCurrencyCents,
  parseCurrencyRate,
} = await import("../../../packages/games-convex-backend/convex/lib/billCurrency.ts");

test("conversion rounds decimal rates exactly and rejects lost or unsafe money", () => {
  assert.equal(convertCurrencyCents(100, "1.005"), 101);
  assert.equal(convertCurrencyCents(10000, " 0.01234 "), 123);
  assert.equal(convertCurrencyCents(1, "0.5"), 1);
  assert.equal(
    convertCurrencyCents(Number.MAX_SAFE_INTEGER, "1"),
    Number.MAX_SAFE_INTEGER,
  );
  assert.equal(convertCurrencyCents(100000000, "0.00000001"), 1);
  for (const rate of [
    "",
    "0",
    "-1",
    "NaN",
    "Infinity",
    "1e2",
    "0.123456789",
    "1000001",
    "1,2",
  ]) {
    assert.throws(() => parseCurrencyRate(rate), undefined, rate);
  }
  for (const amount of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => convertCurrencyCents(amount, "1"));
  }
  assert.throws(() => convertCurrencyCents(1, "0.49999999"), /below 0.01/);
  assert.throws(
    () => convertCurrencyCents(Number.MAX_SAFE_INTEGER, "2"),
    /money range/,
  );
});

function ledger() {
  const docs = new Map([
    ["group", { _id: "group", currency: "₹", name: "Trip" }],
    ["other", { _id: "other", currency: "€", name: "Other" }],
    ["expense", { _id: "expense", groupId: "group", payer_id: "a", participant_ids: ["a", "b"], amount_cents: 10000 }],
    [
      "trash",
      { _id: "trash", groupId: "group", amount_cents: 2500, deleted_at: 42 },
    ],
    ["payment", { _id: "payment", groupId: "group", from_id: "b", to_id: "a", amount_cents: 1000 }],
    [
      "undone",
      { _id: "undone", groupId: "group", amount_cents: 500, voided_at: 43 },
    ],
    ["foreign", { _id: "foreign", groupId: "other", amount_cents: 3000 }],
  ]);
  const tables = {
    bill_expenses: ["expense", "trash", "foreign"],
    bill_payments: ["payment", "undone"],
  };
  const writes = [];
  const ctx = {
    db: {
      get: async (id) => docs.get(id) ?? null,
      patch: async (id, fields) => {
        writes.push(id);
        Object.assign(docs.get(id), fields);
      },
      query: (table) => ({
        withIndex: (index, range) => {
          assert.equal(index, "by_group");
          let groupId;
          range({
            eq: (field, value) => {
              assert.equal(field, "groupId");
              groupId = value;
            },
          });
          return {
            take: async (limit) =>
              tables[table]
                .map((id) => docs.get(id))
                .filter((doc) => doc.groupId === groupId)
                .slice(0, limit),
          };
        },
      }),
    },
  };
  return { ctx, docs, writes, tables };
}

const change = {
  groupId: "group",
  expectedCurrency: "₹",
  currency: "$",
  mode: "convert",
  exchangeRate: "0.5",
};

test("keep amounts changes only the group currency", async () => {
  const { ctx, docs, writes } = ledger();
  const before = globalThis.structuredClone(docs);
  await applyBillCurrencyChange(ctx, { ...change, mode: "keep" });
  before.get("group").currency = "$";
  assert.deepEqual(docs, before);
  assert.deepEqual(writes, ["group"]);
});

test("convert includes trash and undone payments, preserves history, and isolates groups", async () => {
  const { ctx, docs } = ledger();
  await applyBillCurrencyChange(ctx, change);
  assert.equal(docs.get("group").currency, "$");
  for (const [id, amount] of [
    ["expense", 5000],
    ["trash", 1250],
    ["payment", 500],
    ["undone", 250],
  ]) {
    assert.equal(docs.get(id).amount_cents, amount);
  }
  assert.equal(docs.get("trash").deleted_at, 42);
  assert.equal(docs.get("undone").voided_at, 43);
  assert.equal(docs.get("foreign").amount_cents, 3000);
  assert.equal(docs.get("other").currency, "€");
  assert.equal(docs.get("group").summary.totalCents, 5000);
  assert.equal(docs.get("group").summary.expenseCount, 1);
  assert.equal(docs.get("group").summary.paymentCount, 1);
  assert.equal(docs.get("group").summary.members.find((m) => m.memberId === "b").sentCents, 500);
  await assert.rejects(
    () => applyBillCurrencyChange(ctx, change),
    /currency changed/,
  );
});

test("invalid or stale currency changes never write any record", async () => {
  for (const overrides of [
    { groupId: "missing" },
    { expectedCurrency: "€" },
    { currency: "AUD" },
    { currency: "₹" },
    { mode: "guess" },
    { exchangeRate: "0" },
    { exchangeRate: "0.00000001" },
  ]) {
    const { ctx, docs, writes } = ledger();
    const before = globalThis.structuredClone(docs);
    await assert.rejects(() =>
      applyBillCurrencyChange(ctx, { ...change, ...overrides }),
    );
    assert.deepEqual(writes, []);
    assert.deepEqual(docs, before);
  }
  const { ctx, docs, writes } = ledger();
  docs.get("expense").amount_cents = Number.MAX_SAFE_INTEGER;
  const before = globalThis.structuredClone(docs);
  await assert.rejects(
    () => applyBillCurrencyChange(ctx, { ...change, exchangeRate: "1" }),
    /total/,
  );
  assert.deepEqual(writes, []);
  assert.deepEqual(docs, before);
});

test("large ledgers fail before writes and can still keep their amounts", async () => {
  const { ctx, docs, tables, writes } = ledger();
  tables.bill_expenses = Array.from({ length: 1001 }, (_, i) => {
    const id = `large-${i}`;
    docs.set(id, { _id: id, groupId: "group", amount_cents: 100 });
    return id;
  });
  await assert.rejects(() => applyBillCurrencyChange(ctx, change), /1,000/);
  assert.deepEqual(writes, []);
  await applyBillCurrencyChange(ctx, { ...change, mode: "keep" });
  assert.equal(docs.get("group").currency, "$");
});
