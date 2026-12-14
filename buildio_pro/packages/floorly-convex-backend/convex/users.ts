import { v } from "convex/values";
import { vGoogleProfile } from "@convex-dev/auth/methods/google/server";

import { internalMutation } from "./_generated/server";

export const createUserGoogle = internalMutation({
  args: {
    method: v.object({ name: v.literal("google"), profile: vGoogleProfile }),
  },
  returns: v.id("users"),
  handler: async (ctx) => ctx.db.insert("users", { createdAt: Date.now() }),
});
