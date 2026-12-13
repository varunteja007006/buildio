import assert from "node:assert/strict";
import process from "node:process";
import test from "node:test";

import { computeBalances, computeMemberSummary } from "../../../packages/games-convex-backend/convex/lib/billMath.ts";
import { billMemberSummaries } from "../../../packages/games-convex-backend/convex/lib/billSummaryMath.ts";
import { checkCurrencyChanges } from "./currency-integration.mjs";

const url = process.env.BILLEZY_TEST_CONVEX_URL;

test(
  "development backend: expenses, repayments, payment details, trash, and group scoping",
  { skip: !url },
  async () => {
    const call = async (kind, path, args) => {
      const response = await fetch(`${url}/api/${kind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, args, format: "json" }),
      });
      const result = await response.json();
      if (result.status !== "success")
        throw new Error(result.errorMessage ?? JSON.stringify(result));
      return result.value;
    };
    const mutate = (path, args) => call("mutation", path, args);
    const groupIds = [];
    try {
      const create = async (name) => {
        const created = await mutate("bills:createGroup", {
          name,
          currency: "₹",
          memberNames: ["A", "B", "C"],
        });
        groupIds.push(created.groupId);
        return created;
      };
      const first = await create(`Billezy automated check ${Date.now()}`);
      const other = await create(`Billezy scope check ${Date.now()}`);
      const {
        groupId,
        memberIds: [a, b, c],
      } = first;
      const args = {
        groupId,
        description: "Test lunch",
        amountCents: 10000,
        payerId: a,
        participantIds: [a, b, c],
      };
      const read = async () => {
        const group = await call("query", "bills:getGroup", { groupId });
        const overview = await call("query", "billOverview:getGroup", { groupId });
        assert.deepEqual(billMemberSummaries(overview.summary, group.members.map((m) => m.id)), computeMemberSummary(group.members, group.expenses, group.payments));
        assert.equal(overview.summary.expenseCount, group.expenses.length);
        assert.equal(overview.summary.paymentCount, group.payments.length);
        return group;
      };
      const memberDetails = async () =>
        (await read()).members.find((member) => member.id === a).paymentDetails;
      const saveDetails = (paymentDetails, memberId = a) =>
        mutate("billEdits:setMemberPaymentDetails", {
          groupId,
          memberId,
          paymentDetails,
        });
      assert.equal(await memberDetails(), undefined);
      await assert.rejects(
        () => saveDetails("wrong@bank", other.memberIds[0]),
        /Member not found in this group/,
      );
      await assert.rejects(
        () => saveDetails("x".repeat(501)),
        /500 characters/,
      );
      await saveDetails("  example@bank\nPayment note  ");
      assert.equal(await memberDetails(), "example@bank\nPayment note");
      await saveDetails("new@bank");
      assert.equal(await memberDetails(), "new@bank");
      await saveDetails("");
      assert.equal(await memberDetails(), undefined);

      const expenseId = await mutate("bills:addExpense", args);
      await assert.rejects(
        () =>
          mutate("billEdits:updateExpense", {
            groupId,
            expenseId,
            expectedCurrency: "€",
            description: "Stale form",
            amountCents: 100,
            participantIds: [a, b],
          }),
        /currency changed/,
      );
      for (const invalid of [
        { participantIds: [a, b, b] },
        { participantIds: [] },
        { payerId: other.memberIds[0] },
        { participantIds: [other.memberIds[0]] },
        { amountCents: 1.5 },
        { amountCents: Number.MAX_SAFE_INTEGER + 1 },
      ])
        await assert.rejects(() =>
          mutate("bills:addExpense", { ...args, ...invalid }),
        );
      await assert.rejects(() =>
        mutate("billEdits:updateExpense", {
          groupId,
          expenseId,
          description: "Bad",
          amountCents: 100,
          participantIds: [a, a],
        }),
      );
      await assert.rejects(() =>
        mutate("billEdits:updateExpense", {
          groupId: other.groupId,
          expenseId,
          description: "Wrong group",
          amountCents: 100,
          participantIds: [a],
        }),
      );
      const repayment = { groupId, fromId: b, toId: a, amountCents: 3333 };
      await assert.rejects(() =>
        mutate("billPayments:recordPayment", {
          ...repayment,
          fromId: other.memberIds[0],
        }),
      );
      const concurrent = await Promise.allSettled([
        mutate("billPayments:recordPayment", repayment),
        mutate("billPayments:recordPayment", repayment),
      ]);
      assert.equal(
        concurrent.filter((r) => r.status === "fulfilled").length,
        1,
      );
      let group = await read();
      assert.equal(group.payments.length, 1);
      assert.equal(
        computeBalances(group.members, group.expenses, group.payments).find(
          (s) => s.memberId === b,
        ).netCents,
        0,
      );
      const paymentId = group.payments[0].id;
      await assert.rejects(() =>
        mutate("billPayments:undoPayment", {
          groupId: other.groupId,
          paymentId,
        }),
      );
      await assert.rejects(() =>
        mutate("bills:deleteExpense", { groupId: other.groupId, expenseId }),
      );
      await mutate("bills:deleteExpense", { groupId, expenseId });
      group = await read();
      assert.equal(group.expenses.length, 0);
      assert.equal(group.payments.length, 1);
      const listTrash = () =>
        call("query", "billTrash:listExpenses", {
          groupId,
          paginationOpts: { numItems: 20, cursor: null },
        });
      assert.equal((await listTrash()).page[0].id, expenseId);
      const archived = await call("query", "billArchive:getGroup", { groupId });
      assert.equal(archived.expenses[0]._id, expenseId);
      assert.ok(archived.expenses[0].deleted_at);
      assert.equal(archived.payments[0]._id, paymentId);
      assert.ok(
        archived.expenses.every((expense) => expense.groupId === groupId),
      );
      await assert.rejects(() =>
        mutate("billTrash:restoreExpense", {
          groupId: other.groupId,
          expenseId,
        }),
      );
      await mutate("billTrash:restoreExpense", { groupId, expenseId });
      assert.equal((await read()).expenses.length, 1);
      assert.equal((await listTrash()).page.length, 0);
      await mutate("billPayments:undoPayment", { groupId, paymentId });
      assert.equal((await read()).payments.length, 0);
      const afterUndo = await call("query", "billArchive:getGroup", {
        groupId,
      });
      assert.ok(afterUndo.payments[0].voided_at);
      await mutate("billEdits:updateExpense", {
        groupId,
        expenseId,
        description: "Corrected lunch",
        amountCents: 12000,
        participantIds: [a, b],
      });
      assert.equal((await read()).expenses[0].amountCents, 12000);
      await assert.rejects(() =>
        mutate("billTrash:permanentlyDeleteExpense", { groupId, expenseId }),
      );
      await mutate("bills:deleteExpense", { groupId, expenseId });
      await assert.rejects(() =>
        mutate("billTrash:permanentlyDeleteExpense", {
          groupId: other.groupId,
          expenseId,
        }),
      );
      await checkCurrencyChanges({
        call,
        mutate,
        groupId,
        otherGroupId: other.groupId,
        expenseArgs: args,
        repayment,
      });
      await mutate("billTrash:permanentlyDeleteExpense", {
        groupId,
        expenseId,
      });
      assert.equal((await listTrash()).page.length, 0);
      await assert.rejects(() =>
        mutate("billEdits:removeMember", { memberId: b }),
      ); // even voided payment history must retain its members
    } finally {
      // Only delete disposable groups created by this test; never use an existing group.
      for (const groupId of groupIds)
        await mutate("bills:deleteGroup", { groupId });
    }
  },
);
