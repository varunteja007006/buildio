import { defineTable } from "convex/server";
import { v } from "convex/values";

// learning-hub reading progress, keyed by module id (stable content slug).
export const learningHubTables = {
  learning_progress: defineTable({
    accountId: v.id("santa_guests"),
    moduleId: v.string(),
    status: v.union(v.literal("in_progress"), v.literal("completed")),
    completedAt: v.optional(v.number()),
    openedAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_accountId", ["accountId"])
    .index("by_accountId_and_moduleId", ["accountId", "moduleId"]),
};
