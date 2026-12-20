import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

/** Six calendar months, clamped to the last day of the target month (UTC). */
export function billExpiresAt(createdAt: number): number {
  const date = new Date(createdAt);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 6);
  const lastDay = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.getTime();
}

// A failed historical purge can leave links that consume the user's 50 slots.
// Read each bill just once per page, even when several accounts opened it.
export async function pruneMissingBillLinks(
  ctx: MutationCtx,
  cursor: string | null,
): Promise<string | null> {
  const batch = await ctx.db
    .query("bill_recents")
    .withIndex("by_group")
    .paginate({ cursor, numItems: 100 });
  let previous: Id<"bill_groups"> | undefined;
  let missing = false;
  for (const link of batch.page) {
    if (link.groupId !== previous) {
      previous = link.groupId;
      missing = (await ctx.db.get(link.groupId)) === null;
    }
    if (missing) await ctx.db.delete(link._id);
  }
  return batch.isDone ? null : batch.continueCursor;
}

/** Delete at most 100 children per transaction, including trash and voided payments. */
export async function purgeBillRecordsBatch(
  ctx: MutationCtx,
  groupId: Id<"bill_groups">,
): Promise<boolean> {
  let remaining = 100;
  for (const table of [
    "bill_expenses",
    "bill_payments",
    "bill_members",
    "bill_recents",
  ] as const) {
    const records = await ctx.db
      .query(table)
      .withIndex("by_group", (q) => q.eq("groupId", groupId))
      .take(remaining);
    for (const record of records) await ctx.db.delete(record._id);
    remaining -= records.length;
    if (remaining === 0) return false;
  }
  return true;
}
