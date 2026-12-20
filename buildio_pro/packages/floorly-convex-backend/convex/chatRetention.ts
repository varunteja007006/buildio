import { v } from "convex/values";

import { internal } from "./_generated/api.js";
import { internalMutation } from "./_generated/server.js";

const RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const BATCH_SIZE = 100;

export const deleteExpiredMessages = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const cutoff = Date.now() - RETENTION_MS;
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_creation_time", (q) => q.lt("_creationTime", cutoff))
      .take(BATCH_SIZE);
    for (const message of messages)
      await ctx.db.delete("messages", message._id);
    if (messages.length === BATCH_SIZE) {
      await ctx.scheduler.runAfter(
        0,
        internal.chatRetention.deleteExpiredMessages,
        {},
      );
    }
    return null;
  },
});
