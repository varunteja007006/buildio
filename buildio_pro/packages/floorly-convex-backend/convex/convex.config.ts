import auth from "@convex-dev/auth/convex.config.js";
import authGoogle from "@convex-dev/auth/components/google/convex.config.js";
import authPassword from "@convex-dev/auth/components/password/convex.config.js";
import authUsername from "@convex-dev/auth/components/username/convex.config.js";
import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    LIVEKIT_URL: v.optional(v.string()),
    LIVEKIT_API_KEY: v.optional(v.string()),
    LIVEKIT_API_SECRET: v.optional(v.string()),
    AUTH_GOOGLE_CLIENT_ID: v.string(),
    AUTH_GOOGLE_CLIENT_SECRET: v.string(),
    SITE_URL: v.optional(v.string()),
  },
});
app.use(auth);
// Keep existing credential storage mounted. There are no public password methods.
app.use(authPassword);
app.use(authUsername);
app.use(authGoogle, {
  httpPrefix: "/oauth/google",
  env: {
    CLIENT_ID: app.env.AUTH_GOOGLE_CLIENT_ID,
    CLIENT_SECRET: app.env.AUTH_GOOGLE_CLIENT_SECRET,
  },
});
export default app;
