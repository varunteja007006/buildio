import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { betterAuth } from "better-auth/minimal";
import { ConvexError, v } from "convex/values";

import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { env, query, type QueryCtx } from "./_generated/server";
import authConfig from "./auth.config";

export const authComponent = createClient<DataModel>(components.betterAuth);

const google =
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET }
    : undefined;

export const googleEnabled = query({
  args: {},
  returns: v.boolean(),
  handler: () => Boolean(google),
});

export const createAuth = (ctx: GenericCtx<DataModel>) =>
  betterAuth({
    baseURL: env.SITE_URL,
    database: authComponent.adapter(ctx),
    emailAndPassword: { enabled: false },
    socialProviders: google ? { google } : {},
    plugins: [convex({ authConfig })],
  });

// Existing password-only sessions must not grant access to the shared library.
async function googleUser(ctx: QueryCtx) {
  const user = await authComponent.safeGetAuthUser(ctx);
  if (!user) return null;
  const account = await ctx.runQuery(components.betterAuth.adapter.findOne, {
    model: "account",
    where: [
      { field: "userId", value: user._id },
      { field: "providerId", value: "google" },
    ],
  });
  return account ? { name: user.name, email: user.email } : null;
}

export async function requireGoogleUser(ctx: QueryCtx) {
  if (!(await googleUser(ctx)))
    throw new ConvexError("Sign in with Google to open Book.");
}

export const getCurrentUser = query({
  args: {},
  returns: v.union(v.null(), v.object({ name: v.string(), email: v.string() })),
  handler: googleUser,
});
