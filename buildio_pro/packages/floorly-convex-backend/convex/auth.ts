import { setupUsernamePassword } from "@convex-dev/auth/methods/username-password/server";
import { setupGoogle } from "@convex-dev/auth/methods/google/server";
import { setupConvexAuth } from "@convex-dev/auth/server";

import { components, internal } from "./_generated/api";
import { env } from "./_generated/server";

const auth = setupConvexAuth({
  component: components.auth,
  usersTable: "users",
});
export const { signOut, refreshSession, isAuthenticated } = auth;
export const {
  signUpWithUsernamePassword,
  signInWithUsernamePassword,
  changePassword,
} = setupUsernamePassword(auth, {
  component: components.authPassword,
  usernameComponent: components.authUsername,
}).attachUserCallbacks({ createUser: internal.users.createUser });

export const { startSignInWithGoogle, completeSignInWithGoogle } = setupGoogle(
  auth,
  {
    component: components.authGoogle,
    allowedRedirectOrigins: [env.SITE_URL ?? "http://localhost:3031"],
  },
).attachUserCallbacks({ createUser: internal.users.createUserGoogle });
