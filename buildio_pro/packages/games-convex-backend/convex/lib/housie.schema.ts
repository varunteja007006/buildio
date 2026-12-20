import { defineTable } from "convex/server";
import { v } from "convex/values";

export const housieTables = {
  housie_rooms: defineTable({
    code: v.string(),
    hostToken: v.string(),
    numbers: v.array(v.number()),
    generation: v.number(),
    lastActivityAt: v.optional(v.number()),
    autopilot: v.optional(
      v.object({
        intervalSeconds: v.number(),
        nextDrawAt: v.number(),
        jobId: v.id("_scheduled_functions"),
      }),
    ),
  })
    .index("by_code", ["code"])
    .index("by_lastActivityAt", ["lastActivityAt"]),
};
