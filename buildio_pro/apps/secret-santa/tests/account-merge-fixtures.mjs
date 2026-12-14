import assert from "node:assert/strict";
import process from "node:process";

import { ConvexHttpClient } from "convex/browser";

import { api } from "../../../packages/games-convex-backend/convex/_generated/api.js";

const url = process.env.SECRET_SANTA_TEST_CONVEX_URL;
const adminKey = process.env.SECRET_SANTA_TEST_CONVEX_ADMIN_KEY;
export const options = {
  skip: (!url || !adminKey) && "Set the local Convex URL and test admin key",
  timeout: 20_000,
};
export const app = "santa";
const signedIn = "convex-auth";
export const page = { cursor: null, numItems: 20 };

export function fixtures() {
  const origin = new URL(url).origin;
  assert.ok(
    ["localhost", "127.0.0.1", "[::1]"].includes(new URL(origin).hostname),
  );
  assert.match(adminKey, /^(anonymous-|local-)/, "Use a local deployment key");
  const guestClient = new ConvexHttpClient(origin);
  const admin = new ConvexHttpClient(origin);
  admin.setAdminAuth(adminKey);

  // Set up the same app profile and Auth session Google OAuth would create.
  // The local deployment administrator is required for these test fixtures.
  async function google(name) {
    const profile = { id: crypto.randomUUID(), emailVerified: true, name };
    const userId = await admin.function("santaUsers:createUser", undefined, {
      method: { name: "google", profile },
    });
    const client = new ConvexHttpClient(origin);
    const session = await admin.function(
      "public:_internal_dangerous_signIn",
      "auth",
      {
        userId,
        claims: { method: "google", profile },
        componentPath: "authGoogle",
        accessTokenTtlSeconds: 60,
        refreshInactivityTimeoutSeconds: 120,
        sessionMaxLifetimeSeconds: 120,
      },
    );
    client.setAuth(session.accessToken);
    return {
      client,
      token: signedIn,
      userId,
      refreshToken: session.refreshToken,
    };
  }

  const guest = async (name) => ({
    ...(await guestClient.mutation(api.user.createUser, { app, name })),
    client: guestClient,
  });
  const creds = (person, roomCode) => ({ roomCode, userToken: person.token });
  const state = (person, roomCode) =>
    person.client.query(api.secretSanta.getGameState, creds(person, roomCode));
  const room = async (person, roomName) => {
    const { roomCode } = await person.client.mutation(api.rooms.createRoom, {
      app,
      userToken: person.token,
      roomName,
    });
    await person.client.mutation(
      api.secretSanta.initializeGame,
      creds(person, roomCode),
    );
    return roomCode;
  };
  const join = async (person, roomCode) => {
    assert.equal(
      (
        await person.client.mutation(api.rooms.joinRoom, {
          app,
          ...creds(person, roomCode),
        })
      ).success,
      true,
    );
  };
  const source = (person) => ({
    guestToken: person.token,
    sourceId: person.userId,
  });
  const merge = (from, to, args = {}) =>
    to.client.mutation(
      api.santaAccountMerge.merge,
      {
        ...source(from),
        destinationId: to.userId,
        ...args,
      },
      { skipQueue: true },
    );
  const profile = (person) =>
    person.client.query(api.user.getUserByToken, { app, token: person.token });
  return { guest, google, creds, room, join, state, source, merge, profile };
}
