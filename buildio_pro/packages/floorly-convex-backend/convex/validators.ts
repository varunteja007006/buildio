import { v } from "convex/values";

export const color = v.union(
  v.literal("mint"),
  v.literal("violet"),
  v.literal("peach"),
  v.literal("sky"),
);
export const zone = v.union(
  v.literal("floor"),
  v.literal("lounge"),
  v.literal("huddle"),
);
export const summary = v.object({
  id: v.id("offices"),
  name: v.string(),
  inviteCode: v.string(),
});
export const colleague = v.object({
  id: v.id("memberships"),
  name: v.string(),
  color,
  x: v.number(),
  y: v.number(),
  zone,
  isSelf: v.boolean(),
});
export const sessionArgs = { officeId: v.id("offices"), sessionId: v.string() };
