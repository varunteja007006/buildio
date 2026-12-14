import assert from "node:assert/strict";
import test from "node:test";

import { getUserFromToken, googleAccount } from "../../../packages/games-convex-backend/convex/utils.ts";

function context(accountId) {
  return {
    auth: { getUserIdentity: async () => ({ subject: "current-session" }) },
    runQuery: async (_, { sessionId }) => {
      assert.equal(sessionId, "current-session");
      return accountId ? { userId: accountId } : null;
    },
    db: {
      get: async (id) => id === "alice" ? { _id: id, authProvider: "google" } : null,
      query: (table) => ({
        withIndex: (index, where) => {
          const profiles = [
            { _id: table + "-alice", username: "A", accountId: "alice", user_token: "unused" },
            { _id: table + "-guest", username: "G", user_token: "guest-secret" },
          ];
          let result;
          where({
            eq(field, value) {
              assert.equal(index, "by_" + field);
              result = profiles.find((row) => row[field] === value);
            },
          });
          return { unique: async () => result ?? null };
        },
      }),
    },
  };
}

for (const table of ["poker_guests", "scribble_guests"]) {
  test(table + " separates guest credentials and account profiles", async () => {
    const resolve = (id, token = "convex-auth") => getUserFromToken(context(id), table, token);
    assert.equal((await resolve("alice")).id, table + "-alice");
    assert.equal((await resolve("bob")).success, false);
    assert.equal((await resolve(null)).success, false);
    assert.equal((await resolve(null, "unused")).success, false);
    assert.equal((await resolve(null, "guest-secret")).id, table + "-guest");
  });
}

test("account history requires an active Google account", async () => {
  assert.equal((await googleAccount(context("alice")))._id, "alice");
  assert.equal(await googleAccount(context("missing")), null);
  assert.equal(await googleAccount(context(null)), null);
});
