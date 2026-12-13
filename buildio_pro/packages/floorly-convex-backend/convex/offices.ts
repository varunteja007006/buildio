import { ConvexError, v } from "convex/values";

import { mutation, query } from "./_generated/server";
import { cleanText, requireMember, requireUser } from "./helpers";
import { getZone, MAX_MEMBERS, MAX_SESSIONS, SESSION_TTL } from "./map";
import { colleague, color, summary } from "./validators";

const profile = { displayName: v.string(), color };

export const create = mutation({
  args: { name: v.string(), ...profile },
  returns: v.object({ officeId: v.id("offices"), inviteCode: v.string() }),
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const memberships = await ctx.db
      .query("memberships")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .take(12);
    if (memberships.length >= 12)
      throw new ConvexError("You can join up to 12 offices.");
    const name = cleanText(args.name, "Office name", 60);
    const displayName = cleanText(args.displayName, "Display name", 32);
    const inviteCode = crypto.randomUUID().replaceAll("-", "");
    const officeId = await ctx.db.insert("offices", {
      name,
      ownerId: userId,
      inviteCode,
    });
    await ctx.db.insert("memberships", {
      officeId,
      userId,
      name: displayName,
      color: args.color,
    });
    return { officeId, inviteCode };
  },
});

export const join = mutation({
  args: { inviteCode: v.string(), ...profile },
  returns: v.id("offices"),
  handler: async (ctx, args) => {
    const userId = await requireUser(ctx);
    const inviteCode = args.inviteCode.trim().toLowerCase();
    if (!/^[0-9a-f]{32}$/.test(inviteCode))
      throw new ConvexError("That invite code is invalid.");
    const office = await ctx.db
      .query("offices")
      .withIndex("by_invite", (q) => q.eq("inviteCode", inviteCode))
      .unique();
    if (!office) throw new ConvexError("That invite code is invalid.");
    const existing = await ctx.db
      .query("memberships")
      .withIndex("by_office_user", (q) =>
        q.eq("officeId", office._id).eq("userId", userId),
      )
      .unique();
    const name = cleanText(args.displayName, "Display name", 32);
    if (existing) {
      await ctx.db.patch(existing._id, { name, color: args.color });
      return office._id;
    }
    const [members, mine] = await Promise.all([
      ctx.db
        .query("memberships")
        .withIndex("by_office", (q) => q.eq("officeId", office._id))
        .take(MAX_MEMBERS),
      ctx.db
        .query("memberships")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .take(12),
    ]);
    if (members.length >= MAX_MEMBERS)
      throw new ConvexError("This office is full (24 colleagues).");
    if (mine.length >= 12)
      throw new ConvexError("You can join up to 12 offices.");
    await ctx.db.insert("memberships", {
      officeId: office._id,
      userId,
      name,
      color: args.color,
    });
    return office._id;
  },
});

export const mine = query({
  args: {},
  returns: v.array(summary),
  handler: async (ctx) => {
    const userId = await requireUser(ctx);
    const memberships = await ctx.db
      .query("memberships")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .take(12);
    const result = [];
    for (const member of memberships) {
      const office = await ctx.db.get(member.officeId);
      if (office)
        result.push({
          id: office._id,
          name: office.name,
          inviteCode: office.inviteCode,
        });
    }
    return result;
  },
});

export const state = query({
  args: { officeId: v.id("offices") },
  returns: v.object({ office: summary, colleagues: v.array(colleague) }),
  handler: async (ctx, { officeId }) => {
    const self = await requireMember(ctx, officeId);
    const office = await ctx.db.get(officeId);
    if (!office) throw new ConvexError("This office no longer exists.");
    const [members, sessions] = await Promise.all([
      ctx.db
        .query("memberships")
        .withIndex("by_office", (q) => q.eq("officeId", officeId))
        .take(MAX_MEMBERS),
      ctx.db
        .query("sessions")
        .withIndex("by_office", (q) => q.eq("officeId", officeId))
        .take(MAX_SESSIONS),
    ]);
    const active = sessions.filter(
      (s) => s.lastSeen > Date.now() - SESSION_TTL,
    );
    const colleagues = members.flatMap((member) => {
      const session = active
        .filter((s) => s.memberId === member._id)
        .sort((a, b) => b.lastSeen - a.lastSeen)[0];
      return session
        ? [
            {
              id: member._id,
              name: member.name,
              color: member.color,
              x: session.x,
              y: session.y,
              zone: getZone(session),
              isSelf: member._id === self._id,
            },
          ]
        : [];
    });
    return {
      office: {
        id: office._id,
        name: office.name,
        inviteCode: office.inviteCode,
      },
      colleagues,
    };
  },
});
