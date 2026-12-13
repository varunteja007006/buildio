import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

import { color } from "./validators";

export default defineSchema({
  users: defineTable({ createdAt: v.number() }),
  offices: defineTable({
    name: v.string(),
    ownerId: v.id("users"),
    inviteCode: v.string(),
  }).index("by_invite", ["inviteCode"]),
  memberships: defineTable({
    officeId: v.id("offices"),
    userId: v.id("users"),
    name: v.string(),
    color,
    lastChatAt: v.optional(v.number()),
    lastVoiceAt: v.optional(v.number()),
  })
    .index("by_office", ["officeId"])
    .index("by_user", ["userId"])
    .index("by_office_user", ["officeId", "userId"]),
  sessions: defineTable({
    officeId: v.id("offices"),
    memberId: v.id("memberships"),
    sessionId: v.string(),
    x: v.number(),
    y: v.number(),
    lastSeen: v.number(),
    lastMoveAt: v.number(),
  })
    .index("by_office", ["officeId"])
    .index("by_member", ["memberId"])
    .index("by_member_session", ["memberId", "sessionId"]),
  messages: defineTable({
    officeId: v.id("offices"),
    memberId: v.id("memberships"),
    text: v.string(),
    name: v.string(),
  }).index("by_office", ["officeId"]),
});
