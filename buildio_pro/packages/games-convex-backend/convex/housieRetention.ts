import { v } from "convex/values";

import { internal } from "./_generated/api.js";
import { internalMutation } from "./_generated/server.js";

const RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const BATCH_SIZE = 100;

export const deleteInactiveRooms = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const now = Date.now();
    const rooms = await ctx.db
      .query("housie_rooms")
      .withIndex("by_lastActivityAt", (q) =>
        q.lte("lastActivityAt", now - RETENTION_MS),
      )
      .take(BATCH_SIZE);
    for (const room of rooms) {
      // Give rooms created before activity tracking a full retention period.
      if (room.lastActivityAt === undefined) {
        await ctx.db.patch(room._id, { lastActivityAt: now });
        continue;
      }
      if (room.autopilot) {
        const job = await ctx.db.system.get(
          "_scheduled_functions",
          room.autopilot.jobId,
        );
        if (job?.state.kind === "pending" || job?.state.kind === "inProgress") {
          await ctx.db.patch(room._id, { lastActivityAt: now });
          continue;
        }
      }
      await ctx.db.delete(room._id);
    }
    if (rooms.length === BATCH_SIZE) {
      await ctx.scheduler.runAfter(
        0,
        internal.housieRetention.deleteInactiveRooms,
        {},
      );
    }
    return null;
  },
});
