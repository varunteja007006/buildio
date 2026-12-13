import { ConvexError, v } from "convex/values";

import { mutation, query } from "./_generated/server";
import { cleanText, requireMember } from "./helpers";

export const list = query({
  args: { officeId: v.id("offices") },
  returns: v.array(
    v.object({
      id: v.id("messages"),
      name: v.string(),
      text: v.string(),
      createdAt: v.number(),
    }),
  ),
  handler: async (ctx, { officeId }) => {
    await requireMember(ctx, officeId);
    const rows = await ctx.db
      .query("messages")
      .withIndex("by_office", (q) => q.eq("officeId", officeId))
      .order("desc")
      .take(50);
    return rows
      .reverse()
      .map((row) => ({
        id: row._id,
        name: row.name,
        text: row.text,
        createdAt: row._creationTime,
      }));
  },
});

export const send = mutation({
  args: { officeId: v.id("offices"), text: v.string() },
  returns: v.null(),
  handler: async (ctx, { officeId, text }) => {
    const member = await requireMember(ctx, officeId);
    const content = cleanText(text, "Message", 500);
    const now = Date.now();
    if (member.lastChatAt && now - member.lastChatAt < 1_000)
      throw new ConvexError("Wait a moment before sending another message.");
    await ctx.db.patch(member._id, { lastChatAt: now });
    await ctx.db.insert("messages", {
      officeId,
      memberId: member._id,
      name: member.name,
      text: content,
    });
    // This MVP intentionally retains at most 100 messages per office.
    const oldest = await ctx.db
      .query("messages")
      .withIndex("by_office", (q) => q.eq("officeId", officeId))
      .take(101);
    if (oldest.length > 100 && oldest[0]) await ctx.db.delete(oldest[0]._id);
    return null;
  },
});
