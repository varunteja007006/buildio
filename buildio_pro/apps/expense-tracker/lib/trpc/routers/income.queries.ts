import { and, count, desc, eq } from "drizzle-orm";

import { protectedProcedure } from "../init";
import {
  calculatePagination,
  createPaginationMeta,
} from "../schemas/pagination.schema";
import { monthlyTotals, numericToNumber } from "./analytics.helpers";
import { incomeIdInput, listIncomesInput, toIncomeDto } from "./income.schemas";
import { requireIncome, selectIncomes } from "./income.select";

export const listIncomes = protectedProcedure
  .input(listIncomesInput)
  .query(async ({ input, ctx }) => {
    const { db, dbSchema, user } = ctx;

    const [total] = await db
      .select({ count: count() })
      .from(selectIncomes(db, user.id).as("owned_incomes"));

    const totalItems = Number(total?.count ?? 0);
    const { offset } = calculatePagination(input, totalItems);

    const rows = await selectIncomes(db, user.id)
      .orderBy(
        desc(dbSchema.financialTransaction.transactionDate),
        desc(dbSchema.income.id),
      )
      .limit(input.limit)
      .offset(offset);

    return {
      data: rows.map(toIncomeDto),
      meta: createPaginationMeta(input, totalItems),
    };
  });

export const getAnalytics = protectedProcedure.query(async ({ ctx }) => {
  const { db, dbSchema, user } = ctx;

  const rows = await selectIncomes(db, user.id);

  const allIncomes = rows.map(toIncomeDto);

  const expenseRows = await db
    .select({ transaction: dbSchema.financialTransaction })
    .from(dbSchema.expense)
    .innerJoin(
      dbSchema.financialTransaction,
      eq(dbSchema.expense.transactionId, dbSchema.financialTransaction.id),
    )
    .where(
      and(
        eq(dbSchema.expense.userId, user.id),
        eq(dbSchema.financialTransaction.userId, user.id),
      ),
    );

  const totalIncome = allIncomes.reduce((sum, item) => sum + item.amount, 0);

  const totalExpenses = expenseRows.reduce(
    (sum, item) => sum + numericToNumber(item.transaction.amount),
    0,
  );

  const netIncome = totalIncome - totalExpenses;

  const monthlyBreakdown = monthlyTotals(allIncomes);

  const sourceMap = new Map<string, number>();
  allIncomes.forEach((item) => {
    const sourceName = item.source?.name || "Unspecified";
    const current = sourceMap.get(sourceName) || 0;
    sourceMap.set(sourceName, current + item.amount);
  });

  const sourceBreakdown = Array.from(sourceMap.entries())
    .map(([source, amount]) => ({
      source,
      amount,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    totalIncome,
    netIncome,
    monthlyBreakdown,
    sourceBreakdown,
  };
});

export const getIncomeById = protectedProcedure
  .input(incomeIdInput)
  .query(async ({ input, ctx }) => {
    return toIncomeDto(
      await requireIncome(ctx.db, ctx.user.id, input.incomeId),
    );
  });
