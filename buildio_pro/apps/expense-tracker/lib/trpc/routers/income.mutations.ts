import { TRPCError } from "@trpc/server";
import { and, eq, inArray } from "drizzle-orm";

import type { db } from "@/lib/db";
import { dbSchema } from "@/lib/db/schema";

import { protectedProcedure } from "../init";
import {
  bulkDeleteInput,
  createIncomeInput,
  incomeIdInput,
  toIncomeDto,
  updateIncomeInput,
} from "./income.schemas";
import { requireIncome, selectIncomes } from "./income.select";

async function validateSource(client: typeof db, sourceId?: string | null) {
  if (sourceId == null) return;

  const source = await client.query.incomeSource.findFirst({
    where: eq(dbSchema.incomeSource.id, sourceId),
    columns: { id: true },
  });
  if (!source) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Income source not found",
    });
  }
}

export const createIncome = protectedProcedure
  .input(createIncomeInput)
  .mutation(async ({ input, ctx }) => {
    const { db, user } = ctx;

    await validateSource(db, input.sourceId);

    const result = await db.transaction(async (tx) => {
      const [transaction] = await tx
        .insert(dbSchema.financialTransaction)
        .values({
          userId: user.id,
          amount: input.amount,
          direction: "credit",
          transactionType: "income",
          merchantName: input.name,
          description: input.name,
        })
        .returning();

      const [incomeRecord] = await tx
        .insert(dbSchema.income)
        .values({
          userId: user.id,
          transactionId: transaction!.id,
          name: input.name,
          sourceId: input.sourceId || null,
        })
        .returning();

      const [row] = await selectIncomes(tx, user.id, incomeRecord!.id).limit(1);
      return row;
    });

    if (!result) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to create income",
      });
    }

    return toIncomeDto(result);
  });

export const updateIncome = protectedProcedure
  .input(updateIncomeInput)
  .mutation(async ({ input, ctx }) => {
    const { db, user } = ctx;
    const { incomeId, ...updates } = input;

    const { income: existingIncome } = await requireIncome(
      db,
      user.id,
      incomeId,
    );
    await validateSource(db, updates.sourceId);

    await db.transaction(async (tx) => {
      const incomePayload: Record<string, unknown> = {
        updatedAt: new Date(),
      };
      if (updates.name !== undefined) {
        incomePayload.name = updates.name;
      }
      if (updates.sourceId !== undefined) {
        incomePayload.sourceId = updates.sourceId;
      }

      await tx
        .update(dbSchema.income)
        .set(incomePayload)
        .where(
          and(
            eq(dbSchema.income.id, incomeId),
            eq(dbSchema.income.userId, user.id),
          ),
        );

      if (updates.amount !== undefined || updates.name !== undefined) {
        const transactionPayload: Record<string, unknown> = {
          updatedAt: new Date(),
        };
        if (updates.amount !== undefined) {
          transactionPayload.amount = updates.amount;
        }
        if (updates.name !== undefined) {
          transactionPayload.merchantName = updates.name;
          transactionPayload.description = updates.name;
        }
        await tx
          .update(dbSchema.financialTransaction)
          .set(transactionPayload)
          .where(
            and(
              eq(
                dbSchema.financialTransaction.id,
                existingIncome.transactionId,
              ),
              eq(dbSchema.financialTransaction.userId, user.id),
            ),
          );
      }
    });

    return toIncomeDto(await requireIncome(db, user.id, incomeId));
  });

async function deleteOwnedIncomes(
  client: typeof db,
  userId: string,
  ids: string[],
) {
  const { income, financialTransaction } = dbSchema;
  return client.transaction(async (tx) => {
    const deleted = await tx
      .delete(income)
      .where(and(eq(income.userId, userId), inArray(income.id, ids)))
      .returning({ id: income.id, transactionId: income.transactionId });

    if (deleted.length > 0) {
      await tx.delete(financialTransaction).where(
        and(
          eq(financialTransaction.userId, userId),
          inArray(
            financialTransaction.id,
            deleted.map((row) => row.transactionId),
          ),
        ),
      );
    }

    return deleted.map((row) => row.id);
  });
}

export const deleteIncome = protectedProcedure
  .input(incomeIdInput)
  .mutation(async ({ input, ctx }) => {
    const deletedIds = await deleteOwnedIncomes(ctx.db, ctx.user.id, [
      input.incomeId,
    ]);
    if (!deletedIds.length) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Income not found" });
    }
    return { success: true };
  });

export const deleteIncomes = protectedProcedure
  .input(bulkDeleteInput)
  .mutation(async ({ input, ctx }) => {
    const deletedIds = await deleteOwnedIncomes(
      ctx.db,
      ctx.user.id,
      input.incomeIds,
    );
    if (!deletedIds.length) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "No incomes found to delete",
      });
    }

    const deleted = new Set(deletedIds);
    return {
      success: true,
      deletedIds,
      notFoundIds: input.incomeIds.filter((id) => !deleted.has(id)),
      skipped: [],
      message: `${deletedIds.length} income(s) deleted successfully`,
    };
  });
