import { TRPCError } from "@trpc/server";
import { and, count, desc, eq } from "drizzle-orm";

import { protectedProcedure } from "../init";
import {
  calculatePagination,
  createPaginationMeta,
} from "../schemas/pagination.schema";
import { monthlyTotals, numericToNumber } from "./analytics.helpers";
import {
  expenseIdInput,
  listExpensesInput,
  toExpenseDto,
} from "./expense.schemas";

export const listExpenses = protectedProcedure
  .input(listExpensesInput)
  .query(async ({ input, ctx }) => {
    const { db, dbSchema, user } = ctx;
    const { categoryId, budgetId, sortBy, sortOrder } = input;

    const filters = [eq(dbSchema.expense.userId, user.id)];

    if (categoryId) {
      filters.push(eq(dbSchema.expense.categoryId, categoryId));
    }

    if (budgetId) {
      filters.push(eq(dbSchema.expense.budgetId, budgetId));
    }

    const whereClause = filters.length === 1 ? filters[0] : and(...filters);

    const [total] = await db
      .select({ count: count() })
      .from(dbSchema.expense)
      .where(whereClause);

    const totalItems = Number(total?.count ?? 0);
    const { offset } = calculatePagination(input, totalItems);

    const orderBy =
      sortBy === "amount"
        ? sortOrder === "asc"
          ? dbSchema.financialTransaction.amount
          : desc(dbSchema.financialTransaction.amount)
        : sortOrder === "asc"
          ? dbSchema.expense.createdAt
          : desc(dbSchema.expense.createdAt);

    const rows = await db
      .select({
        expense: dbSchema.expense,
        transaction: dbSchema.financialTransaction,
        category: dbSchema.expenseCategory,
        budget: dbSchema.budget,
      })
      .from(dbSchema.expense)
      .innerJoin(
        dbSchema.financialTransaction,
        eq(dbSchema.expense.transactionId, dbSchema.financialTransaction.id),
      )
      .leftJoin(
        dbSchema.expenseCategory,
        eq(dbSchema.expense.categoryId, dbSchema.expenseCategory.id),
      )
      .leftJoin(
        dbSchema.budget,
        eq(dbSchema.expense.budgetId, dbSchema.budget.id),
      )
      .where(whereClause)
      .orderBy(orderBy)
      .limit(input.limit)
      .offset(offset);

    return {
      data: rows.map(toExpenseDto),
      meta: createPaginationMeta(input, totalItems),
    };
  });

export const getAnalytics = protectedProcedure.query(async ({ ctx }) => {
  const { db, dbSchema, user } = ctx;

  const rows = await db
    .select({
      expense: dbSchema.expense,
      transaction: dbSchema.financialTransaction,
      category: dbSchema.expenseCategory,
    })
    .from(dbSchema.expense)
    .innerJoin(
      dbSchema.financialTransaction,
      eq(dbSchema.expense.transactionId, dbSchema.financialTransaction.id),
    )
    .leftJoin(
      dbSchema.expenseCategory,
      eq(dbSchema.expense.categoryId, dbSchema.expenseCategory.id),
    )
    .where(eq(dbSchema.expense.userId, user.id));

  const allExpenses = rows.map((row) => ({
    expense: row.expense,
    amount: numericToNumber(row.transaction.amount),
    transactionDate: row.transaction.transactionDate,
    category: row.category,
  }));

  const totalSpending = allExpenses.reduce((sum, item) => sum + item.amount, 0);

  const recurringExpenses = allExpenses.filter(
    (item) => item.expense.isRecurring,
  );
  const totalRecurring = recurringExpenses.reduce(
    (sum, item) => sum + item.amount,
    0,
  );

  const monthlyBreakdown = monthlyTotals(allExpenses);

  const categoryMap = new Map<
    string,
    { amount: number; count: number; name: string }
  >();
  allExpenses.forEach((item) => {
    const categoryName = item.category?.name || "Uncategorized";
    const current = categoryMap.get(categoryName) || {
      amount: 0,
      count: 0,
      name: categoryName,
    };
    categoryMap.set(categoryName, {
      amount: current.amount + item.amount,
      count: current.count + 1,
      name: categoryName,
    });
  });

  const categoryBreakdown = Array.from(categoryMap.values()).sort(
    (a, b) => b.amount - a.amount,
  );

  return {
    totalSpending,
    totalRecurring,
    monthlyBreakdown,
    categoryBreakdown,
  };
});

export const getExpenseById = protectedProcedure
  .input(expenseIdInput)
  .query(async ({ input, ctx }) => {
    const { db, dbSchema, user } = ctx;
    const { expenseId } = input;

    const [row] = await db
      .select({
        expense: dbSchema.expense,
        transaction: dbSchema.financialTransaction,
        category: dbSchema.expenseCategory,
        budget: dbSchema.budget,
      })
      .from(dbSchema.expense)
      .innerJoin(
        dbSchema.financialTransaction,
        eq(dbSchema.expense.transactionId, dbSchema.financialTransaction.id),
      )
      .leftJoin(
        dbSchema.expenseCategory,
        eq(dbSchema.expense.categoryId, dbSchema.expenseCategory.id),
      )
      .leftJoin(
        dbSchema.budget,
        eq(dbSchema.expense.budgetId, dbSchema.budget.id),
      )
      .where(
        and(
          eq(dbSchema.expense.id, expenseId),
          eq(dbSchema.expense.userId, user.id),
        ),
      )
      .limit(1);

    if (!row) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Expense not found",
      });
    }

    return toExpenseDto(row);
  });
