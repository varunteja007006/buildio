import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";

import type { Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";

export async function requireUser(ctx: Pick<QueryCtx, "auth" | "runQuery">) {
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new ConvexError("Sign in to enter your office.");
  return userId;
}
export async function requireMember(
  ctx: Pick<QueryCtx, "auth" | "runQuery" | "db">,
  officeId: Id<"offices">,
) {
  const userId = await requireUser(ctx);
  const member = await ctx.db
    .query("memberships")
    .withIndex("by_office_user", (q) =>
      q.eq("officeId", officeId).eq("userId", userId),
    )
    .unique();
  if (!member) throw new ConvexError("You are not a member of this office.");
  return member;
}
export function cleanText(value: string, name: string, maximum: number) {
  const text = value.trim();
  if (!text || text.length > maximum)
    throw new ConvexError(`${name} must contain 1–${maximum} characters.`);
  return text;
}
export function validateSessionId(value: string) {
  if (!/^[a-zA-Z0-9-]{16,64}$/.test(value))
    throw new ConvexError("Invalid browser session.");
}
