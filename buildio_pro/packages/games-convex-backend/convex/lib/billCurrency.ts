import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

import {
  applyExpenseTotal,
  applyPaymentTotal,
  emptyBillSummary,
} from "./billSummaryMath";

export const BILL_CURRENCIES = ["$", "€", "£", "₹", "¥"] as const;
export type BillCurrency = (typeof BILL_CURRENCIES)[number];

/** Require an explicit decimal rate, avoiding floating-point parsing. */
export function parseCurrencyRate(rate: string) {
  const normalized = rate.trim();
  if (!/^\d{1,7}(?:\.\d{1,8})?$/.test(normalized)) {
    throw new Error(
      "Enter a positive exchange rate with up to eight decimal places.",
    );
  }
  const [whole, fraction = ""] = normalized.split(".");
  const numerator = BigInt(whole! + fraction);
  const denominator = 10n ** BigInt(fraction.length);
  if (numerator <= 0n || numerator > 1_000_000n * denominator) {
    throw new Error(
      "Exchange rate must be greater than zero and at most 1,000,000.",
    );
  }
  return { numerator, denominator };
}

/** Round each record half up without floating-point drift. */
export function convertCurrencyCents(cents: number, rate: string): number {
  const { numerator, denominator } = parseCurrencyRate(rate);
  if (!Number.isSafeInteger(cents) || cents <= 0) {
    throw new Error("Amount must be positive, safe integer cents.");
  }
  const rounded =
    (BigInt(cents) * numerator * 2n + denominator) / (denominator * 2n);
  if (rounded === 0n) {
    throw new Error(
      "This rate rounds an amount below 0.01. Keep the amounts or use a different rate.",
    );
  }
  if (rounded > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("Converted amount exceeds the supported money range.");
  }
  return Number(rounded);
}

export interface CurrencyChange {
  groupId: Id<"bill_groups">;
  expectedCurrency: string;
  currency: BillCurrency;
  mode: "keep" | "convert";
  exchangeRate?: string;
}

/** Group links are edit capabilities, matching the other Billezy mutations. */
export async function applyBillCurrencyChange(
  ctx: Pick<MutationCtx, "db">,
  args: CurrencyChange,
): Promise<null> {
  if (!BILL_CURRENCIES.some((currency) => currency === args.currency)) {
    throw new Error("Choose a supported currency.");
  }
  if (args.mode !== "keep" && args.mode !== "convert") {
    throw new Error("Choose whether to keep or convert the amounts.");
  }
  const group = await ctx.db.get(args.groupId);
  if (!group) throw new Error("Group not found.");
  if (group.currency !== args.expectedCurrency) {
    throw new Error(
      "The group currency changed. Close this dialog and try again.",
    );
  }
  if (group.currency === args.currency)
    throw new Error("Choose a different currency.");

  if (args.mode === "convert") {
    // ponytail: cap atomic conversions at 1,000 records; larger groups need a resumable migration.
    const limit = 1_000;
    const [expenses, payments] = await Promise.all([
      ctx.db
        .query("bill_expenses")
        .withIndex("by_group", (q) => q.eq("groupId", args.groupId))
        .take(limit + 1),
      ctx.db
        .query("bill_payments")
        .withIndex("by_group", (q) => q.eq("groupId", args.groupId))
        .take(limit + 1),
    ]);
    const records = [...expenses, ...payments];
    if (records.length > limit) {
      throw new Error(
        "Conversion supports up to 1,000 expense and repayment records. Keep the amounts instead.",
      );
    }
    // Validate even an empty group's rate, then validate every record before writing.
    parseCurrencyRate(args.exchangeRate ?? "");
    const updates = records.map((record) => ({
      id: record._id,
      amount: convertCurrencyCents(
        record.amount_cents,
        args.exchangeRate ?? "",
      ),
    }));
    const total = updates.reduce(
      (sum, update) => sum + BigInt(update.amount),
      0n,
    );
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new Error("Converted total exceeds the supported money range.");
    }
    const summary = emptyBillSummary();
    expenses.forEach((expense, i) => {
      if (!expense.deleted_at)
        applyExpenseTotal(
          summary,
          { ...expense, amount_cents: updates[i]!.amount },
          1,
        );
    });
    payments.forEach((payment, i) => {
      if (!payment.voided_at)
        applyPaymentTotal(
          summary,
          { ...payment, amount_cents: updates[expenses.length + i]!.amount },
          1,
        );
    });
    for (const update of updates) {
      await ctx.db.patch(update.id, { amount_cents: update.amount });
    }
    await ctx.db.patch(args.groupId, {
      summary,
      summary_building: false,
      ledger_version: (group.ledger_version ?? 0) + 1,
    });
  }
  await ctx.db.patch(args.groupId, { currency: args.currency });
  return null;
}
