import assert from "node:assert/strict";

export async function checkCurrencyChanges({
  call,
  mutate,
  groupId,
  otherGroupId,
  expenseArgs,
  repayment,
}) {
  await mutate("billEdits:updateGroupCurrency", {
    groupId,
    expectedCurrency: "₹",
    currency: "€",
    mode: "keep",
  });
  const kept = await call("query", "billArchive:getGroup", { groupId });
  assert.equal(kept.group.currency, "€");
  assert.equal(kept.expenses[0].amount_cents, 12000);
  await mutate("billEdits:updateGroupCurrency", {
    groupId,
    expectedCurrency: "€",
    currency: "$",
    mode: "convert",
    exchangeRate: "2",
  });
  const converted = await call("query", "billArchive:getGroup", {
    groupId,
  });
  assert.equal(converted.group.currency, "$");
  assert.equal(converted.expenses[0].amount_cents, 24000);
  assert.ok(converted.expenses[0].deleted_at);
  assert.equal(converted.payments[0].amount_cents, 6666);
  assert.ok(converted.payments[0].voided_at);
  await assert.rejects(
    () =>
      mutate("bills:addExpense", {
        ...expenseArgs,
        expectedCurrency: "₹",
      }),
    /currency changed/,
  );
  await assert.rejects(
    () =>
      mutate("billPayments:recordPayment", {
        ...repayment,
        expectedCurrency: "₹",
      }),
    /currency changed/,
  );
  assert.equal(
    (await call("query", "bills:getGroup", { groupId: otherGroupId })).currency,
    "₹",
  );
  await assert.rejects(
    () =>
      mutate("billEdits:updateGroupCurrency", {
        groupId,
        expectedCurrency: "€",
        currency: "£",
        mode: "convert",
        exchangeRate: "2",
      }),
    /currency changed/,
  );
}
