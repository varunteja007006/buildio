import type { financialTransaction } from "@/lib/db/schema/financial-transaction.schema";
import { needsReview } from "@/lib/utils/transaction.utils";

import { numericToNumber } from "./analytics.helpers";

type Transaction = typeof financialTransaction.$inferSelect;

export function toTransactionDto<T extends Transaction>(transaction: T) {
  const { amount, balanceAfter, extractionConfidence, ...rest } = transaction;
  return {
    ...rest,
    amount: numericToNumber(amount),
    balanceAfter: balanceAfter ? numericToNumber(balanceAfter) : null,
    extractionConfidence: extractionConfidence
      ? numericToNumber(extractionConfidence)
      : null,
    needsReview: needsReview(extractionConfidence, transaction.reviewedAt),
  };
}
