export const numericToNumber = (value: string | number | null | undefined) => {
  const parsed = Number(value ?? 0);
  return Number.isNaN(parsed) ? 0 : parsed;
};

export const monthKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

export const monthLabel = (key: string) => {
  const [year, month] = key.split("-");
  return new Date(parseInt(year!), parseInt(month!) - 1).toLocaleString(
    "default",
    { month: "short", year: "numeric" },
  );
};

export function monthlyTotals(
  items: { transactionDate: Date; amount: number }[],
) {
  const totals = new Map<string, number>();
  for (const item of items) {
    const key = monthKey(item.transactionDate);
    totals.set(key, (totals.get(key) ?? 0) + item.amount);
  }

  return Array.from(totals)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([rawDate, amount]) => ({
      month: monthLabel(rawDate),
      amount,
      rawDate,
    }));
}

export type StatementMetadata = {
  creditLimit?: number | null;
  availableCredit?: number | null;
  totalAmountDue?: number | null;
  minimumAmountDue?: number | null;
  paymentDueDate?: string | null;
  statementDate?: string | null;
  rewards?: { earned?: number | null; unit?: string | null } | null;
};
