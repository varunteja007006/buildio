import z from "zod";

import { amountSchema } from "@/lib/db/zod-schema/amount.zod.schema";

import { paginationInputSchema } from "../schemas/pagination.schema";
import { numericToNumber } from "./analytics.helpers";

export const createIncomeInput = z.object({
  name: z.string().min(1, "Income name required").max(255),
  amount: amountSchema,
  sourceId: z.uuid().optional(),
});

export const updateIncomeInput = z
  .object({
    incomeId: z.uuid(),
    name: z.string().min(1).max(255).optional(),
    amount: amountSchema.optional(),
    sourceId: z.uuid().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    const hasUpdatableField =
      data.name !== undefined ||
      data.amount !== undefined ||
      data.sourceId !== undefined;

    if (!hasUpdatableField) {
      ctx.addIssue({
        code: "custom",
        path: ["incomeId"],
        message: "Provide at least one field to update",
      });
    }
  });

export const listIncomesInput = paginationInputSchema.extend({});

export const incomeIdInput = z.object({
  incomeId: z.uuid(),
});

export const bulkDeleteInput = z.object({
  incomeIds: z.array(z.uuid()).min(1, "At least one income ID is required"),
});

export type IncomeRow = {
  income: typeof import("../../db/schema/income.schema").income.$inferSelect;
  transaction: typeof import("../../db/schema/financial-transaction.schema").financialTransaction.$inferSelect;
  source:
    | typeof import("../../db/schema/income.schema").incomeSource.$inferSelect
    | null;
};

export const toIncomeDto = (row: IncomeRow) => ({
  ...row.income,
  transaction: row.transaction,
  source: row.source,
  amount: numericToNumber(row.transaction.amount),
  transactionDate: row.transaction.transactionDate,
});
