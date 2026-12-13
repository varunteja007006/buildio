import assert from "node:assert/strict";
import process from "node:process";
import test from "node:test";

const url = process.env.BILLEZY_TEST_CONVEX_URL;

test("development backend: bounded history pages preserve complete totals and exclude trash/voided records", { skip: !url }, async () => {
  const call = async (kind, path, args) => {
    const response = await fetch(`${url}/api/${kind}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path, args, format: "json" }) });
    const result = await response.json();
    if (result.status !== "success") throw new Error(result.errorMessage);
    return result.value;
  };
  const mutate = (path, args) => call("mutation", path, args);
  const { groupId, memberIds: [a, b] } = await mutate("bills:createGroup", { name: `Billezy pagination check ${Date.now()}`, currency: "$", memberNames: ["A", "B"] });
  try {
    const ids = [];
    for (let i = 0; i < 61; i++) ids.push(await mutate("bills:addExpense", { groupId, description: `Expense ${i}`, amountCents: 101, payerId: a, participantIds: [b, a] }));
    await mutate("bills:deleteExpense", { groupId, expenseId: ids[0] });
    await mutate("bills:deleteExpense", { groupId, expenseId: ids[0] }); // idempotent
    const page = (cursor = null, payerId = a, numItems = 50) => call("query", "billHistory:expenses", { groupId, payerId, paginationOpts: { cursor, numItems } });
    const first = await page(null, a, 1000);
    assert.equal(first.page.length, 50);
    assert.equal(first.isDone, false);
    const second = await page(first.continueCursor);
    assert.equal(second.page.length, 10);
    assert.equal(second.isDone, true);
    const combined = [...first.page, ...second.page];
    assert.equal(new Set(combined.map((e) => e.id)).size, 60);
    assert.ok(!combined.some((e) => e.id === ids[0]));
    assert.ok(combined.every((e) => e.payerId === a));
    assert.equal((await page(null, b)).page.length, 0);
    const read = () => call("query", "billOverview:getGroup", { groupId });
    assert.equal((await read()).summary.totalCents, 6060);
    assert.equal((await read()).summary.expenseCount, 60);
    const listPayments = () => call("query", "billHistory:payments", { groupId, paginationOpts: { cursor: null, numItems: 50 } });
    const paymentId = await mutate("billPayments:recordPayment", { groupId, fromId: b, toId: a, amountCents: 100 });
    assert.equal((await listPayments()).page[0].id, paymentId);
    await mutate("billPayments:undoPayment", { groupId, paymentId });
    await mutate("billPayments:undoPayment", { groupId, paymentId });
    assert.equal((await listPayments()).page.length, 0);
    assert.equal((await read()).summary.paymentCount, 0);
    await mutate("billTrash:restoreExpense", { groupId, expenseId: ids[0] });
    assert.equal((await read()).summary.totalCents, 6161);
    assert.equal((await read()).summary.expenseCount, 61);
  } finally {
    await mutate("bills:deleteGroup", { groupId });
  }
});
