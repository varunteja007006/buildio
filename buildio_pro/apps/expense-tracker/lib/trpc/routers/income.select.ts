import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";

import type { db } from "@/lib/db";
import { dbSchema } from "@/lib/db/schema";

const { income, financialTransaction, incomeSource } = dbSchema;

type IncomeClient = Pick<typeof db, "select">;

export function selectIncomes(
  client: IncomeClient,
  userId: string,
  incomeId?: string,
) {
  return client
    .select({ income, transaction: financialTransaction, source: incomeSource })
    .from(income)
    .innerJoin(
      financialTransaction,
      and(
        eq(income.transactionId, financialTransaction.id),
        eq(financialTransaction.userId, userId),
      ),
    )
    .leftJoin(incomeSource, eq(income.sourceId, incomeSource.id))
    .where(
      and(
        eq(income.userId, userId),
        incomeId === undefined ? undefined : eq(income.id, incomeId),
      ),
    );
}

export async function requireIncome(
  client: IncomeClient,
  userId: string,
  incomeId: string,
) {
  const [row] = await selectIncomes(client, userId, incomeId).limit(1);
  if (!row) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Income not found" });
  }
  return row;
}
