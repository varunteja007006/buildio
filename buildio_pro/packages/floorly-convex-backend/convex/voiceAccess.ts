import { ConvexError, v } from "convex/values";

import { internalMutation } from "./_generated/server";
import { requireMember } from "./helpers";
import { SESSION_TTL } from "./map";

export const authorize = internalMutation({
  args: { officeId: v.id("offices") },
  returns: v.object({
    identity: v.string(),
    name: v.string(),
    room: v.string(),
  }),
  handler: async (ctx, { officeId }) => {
    const member = await requireMember(ctx, officeId);
    const now = Date.now();
    const sessions = await ctx.db
      .query("sessions")
      .withIndex("by_member", (q) => q.eq("memberId", member._id))
      .take(3);
    if (!sessions.some((s) => s.lastSeen > now - SESSION_TTL))
      throw new ConvexError("Enter the office before joining voice.");
    if (member.lastVoiceAt && now - member.lastVoiceAt < 2_000)
      throw new ConvexError("Wait a moment before joining voice again.");
    await ctx.db.patch(member._id, { lastVoiceAt: now });
    return {
      identity: member._id,
      name: member.name,
      room: `floorly:${officeId}`,
    };
  },
});
