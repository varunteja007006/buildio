import assert from "node:assert/strict";
import test from "node:test";

import { computeMemberSummary } from "../../../packages/games-convex-backend/convex/lib/billMath.ts";
import { applyExpenseTotal, applyPaymentTotal, billMemberSummaries, emptyBillSummary } from "../../../packages/games-convex-backend/convex/lib/billSummaryMath.ts";

test("incremental totals match the complete ledger through 1000 additions, edits, trash/restore and repayments", () => {
  const members = ["a", "b", "c", "d"].map((id) => ({ id }));
  const summary = emptyBillSummary();
  const expenses = [];
  const payments = [];
  for (let i = 0; i < 1000; i++) {
    const expense = { amount_cents: (i * 7919) % 100001 + 1, payer_id: members[i % 4].id, participant_ids: members.slice(i % 3).map((m) => m.id) };
    expenses.push(expense);
    applyExpenseTotal(summary, expense, 1);
    if (i % 3 === 0) {
      const previous = expenses[i >> 1];
      if (!previous.deleted_at) applyExpenseTotal(summary, previous, -1);
      previous.deleted_at = 1;
    }
    if (i % 5 === 0) {
      const previous = expenses[i >> 1];
      if (previous.deleted_at) {
        previous.deleted_at = undefined;
        applyExpenseTotal(summary, previous, 1);
      }
    }
    if (i % 7 === 0) {
      applyExpenseTotal(summary, expense, -1);
      expense.amount_cents += 53;
      expense.participant_ids = ["c", "a", "d"];
      applyExpenseTotal(summary, expense, 1);
    }
    if (i % 11 === 0) {
      const payment = { amount_cents: i + 1, from_id: "b", to_id: "a" };
      payments.push(payment);
      applyPaymentTotal(summary, payment, 1);
    }
    if (i % 13 === 0 && payments.length) {
      const payment = payments.pop();
      applyPaymentTotal(summary, payment, -1);
    }
    const active = expenses.filter((e) => !e.deleted_at);
    assert.equal(summary.totalCents, active.reduce((sum, e) => sum + e.amount_cents, 0));
    assert.equal(summary.expenseCount, active.length);
    assert.equal(summary.paymentCount, payments.length);
    assert.deepEqual(billMemberSummaries(summary, members.map((m) => m.id)), computeMemberSummary(
      members,
      active.map((e) => ({ amountCents: e.amount_cents, payerId: e.payer_id, participantIds: e.participant_ids })),
      payments.map((p) => ({ amountCents: p.amount_cents, fromId: p.from_id, toId: p.to_id })),
    ));
  }
});

test("summary preserves remainder order, legacy duplicate IDs, empty members and safe integer limits", () => {
  const summary = emptyBillSummary();
  const expense = { amount_cents: 101, payer_id: "a", participant_ids: ["c", "b", "c"] };
  applyExpenseTotal(summary, expense, 1);
  assert.deepEqual(billMemberSummaries(summary, ["c", "b", "a", "empty"]).map((m) => m.shareCents), [51, 50, 0, 0]);
  applyExpenseTotal(summary, expense, -1);
  assert.equal(summary.totalCents, 0);
  assert.ok(summary.members.every((m) => m.paidCents === 0 && m.shareCents === 0));
  applyExpenseTotal(summary, { ...expense, amount_cents: Number.MAX_SAFE_INTEGER }, 1);
  assert.throws(() => applyExpenseTotal(summary, { ...expense, amount_cents: 1 }, 1), /money range/);
});
