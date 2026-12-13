import type { Id } from "../_generated/dataModel";

export interface BillMemberTotal {
  memberId: Id<"bill_members">;
  paidCents: number;
  shareCents: number;
  sentCents: number;
  receivedCents: number;
}

export interface BillSummary {
  totalCents: number;
  expenseCount: number;
  paymentCount: number;
  members: BillMemberTotal[];
}

export function emptyBillSummary(): BillSummary {
  return { totalCents: 0, expenseCount: 0, paymentCount: 0, members: [] };
}

function add(a: number, b: number) {
  const value = a + b;
  if (!Number.isSafeInteger(value) || !Number.isSafeInteger(b))
    throw new Error("Amount exceeds the supported money range");
  return value;
}

function member(summary: BillSummary, memberId: Id<"bill_members">) {
  let value = summary.members.find((m) => m.memberId === memberId);
  if (!value) {
    value = {
      memberId,
      paidCents: 0,
      shareCents: 0,
      sentCents: 0,
      receivedCents: 0,
    };
    summary.members.push(value);
  }
  return value;
}

/** Apply exact deltas, including the stored participant order for remainder cents. */
export function applyExpenseTotal(
  summary: BillSummary,
  expense: {
    amount_cents: number;
    payer_id: Id<"bill_members">;
    participant_ids: Id<"bill_members">[];
  },
  direction: 1 | -1,
) {
  const participants = [...new Set(expense.participant_ids)];
  if (
    !participants.length ||
    !Number.isSafeInteger(expense.amount_cents) ||
    expense.amount_cents <= 0
  )
    throw new Error("Expense must have a valid amount and participants");
  const amount = expense.amount_cents * direction;
  summary.totalCents = add(summary.totalCents, amount);
  summary.expenseCount += direction;
  const payer = member(summary, expense.payer_id);
  payer.paidCents = add(payer.paidCents, amount);
  const share = Math.floor(expense.amount_cents / participants.length);
  const remainder = expense.amount_cents % participants.length;
  participants.forEach((id, index) => {
    const participant = member(summary, id);
    participant.shareCents = add(
      participant.shareCents,
      direction * (share + (index < remainder ? 1 : 0)),
    );
  });
}

export function applyPaymentTotal(
  summary: BillSummary,
  payment: {
    amount_cents: number;
    from_id: Id<"bill_members">;
    to_id: Id<"bill_members">;
  },
  direction: 1 | -1,
) {
  const from = member(summary, payment.from_id);
  const to = member(summary, payment.to_id);
  from.sentCents = add(from.sentCents, direction * payment.amount_cents);
  to.receivedCents = add(to.receivedCents, direction * payment.amount_cents);
  summary.paymentCount += direction;
}

export function billMemberSummaries(summary: BillSummary, memberIds: string[]) {
  return memberIds.map((id) => {
    const total = summary.members.find((m) => m.memberId === id) ?? {
      memberId: id,
      paidCents: 0,
      shareCents: 0,
      sentCents: 0,
      receivedCents: 0,
    };
    const net =
      BigInt(total.paidCents) -
      BigInt(total.shareCents) +
      BigInt(total.sentCents) -
      BigInt(total.receivedCents);
    const netCents = Number(net);
    if (!Number.isSafeInteger(netCents))
      throw new Error("Amount exceeds the supported money range");
    return { ...total, netCents };
  });
}
