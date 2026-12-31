import { setupGoogle } from "@convex-dev/auth/methods/google/server";
import { setupConvexAuth } from "@convex-dev/auth/server";

import { components, internal } from "./_generated/api";
import { env } from "./_generated/server";

const auth = setupConvexAuth({
  component: components.auth,
  usersTable: "santa_guests",
});

export const { signOut, refreshSession, isAuthenticated } = auth;

// Use the existing Google callback, with exact, deployment-specific return origins.
const site = env.SITE_URL ?? "http://localhost:3024";
const gameOrigins = site.startsWith("http://localhost:")
  ? ["http://localhost:3020", "http://localhost:3021", "http://localhost:3023", "http://localhost:3032"]
  : [
      "https://billezy.buildio.pro",
      "https://poker-planner.buildio.pro",
      "https://scribble.buildio.pro",
      "https://learning-hub.buildio.pro",
    ];

export const { startSignInWithGoogle, completeSignInWithGoogle } = setupGoogle(
  auth,
  {
    component: components.authGoogle,
    allowedRedirectOrigins: [site, ...gameOrigins],
  },
).attachUserCallbacks({ createUser: internal.santaUsers.createUser });
