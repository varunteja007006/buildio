import assert from "node:assert/strict";
import process from "node:process";
import test from "node:test";

import { ConvexHttpClient } from "convex/browser";
import { ConvexError } from "convex/values";

import { getErrorMessage } from "../../../packages/game-ui/src/lib/convex-errors.ts";
import { api } from "../../../packages/games-convex-backend/convex/_generated/api.js";

const url = process.env.SECRET_SANTA_TEST_CONVEX_URL;

test(
  "removal errors retain their explanation with production error redaction",
  {
    skip: !url && "Set SECRET_SANTA_TEST_CONVEX_URL to a local deployment",
    timeout: 10_000,
  },
  async () => {
    const target = new URL(url);
    assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(target.hostname));
    const client = new ConvexHttpClient(target.origin);
    const [host, guest, third] = await Promise.all(
      ["Host", "Guest", "Third"].map((name) =>
        client.mutation(api.user.createUser, { app: "santa", name }),
      ),
    );
    const { roomCode } = await client.mutation(api.rooms.createRoom, {
      app: "santa",
      userToken: host.token,
      roomName: "Removal feedback",
    });
    const args = (user) => ({ roomCode, userToken: user.token });
    const kick = (user, participant) =>
      client.mutation(api.secretSanta.kickParticipant, {
        ...args(user),
        targetUserId: participant.userId,
      });
    const expectFeedback = (message) => (error) => {
      assert.ok(error instanceof ConvexError);
      assert.equal(error.data, message);
      assert.equal(
        getErrorMessage(error, "Failed to remove participant"),
        message,
      );
      return true;
    };
    await client.mutation(api.secretSanta.initializeGame, args(host));
    await client.mutation(api.rooms.joinRoom, { ...args(guest), app: "santa" });
    await client.mutation(api.secretSanta.runDraw, args(host));

    await assert.rejects(
      kick(host, guest),
      expectFeedback(
        "Kicking would drop the room below the 2-participant minimum",
      ),
    );
    const unchanged = await client.query(
      api.secretSanta.getGameState,
      args(host),
    );
    assert.equal(unchanged.participants.length, 2);
    assert.equal(unchanged.status, "drawn");
    assert.ok(unchanged.my_recipient);
    await assert.rejects(
      kick(guest, host),
      expectFeedback("Only the host can do that"),
    );
    await assert.rejects(
      kick(host, host),
      expectFeedback("The host can't be kicked"),
    );

    await client.mutation(api.rooms.joinRoom, { ...args(third), app: "santa" });
    assert.deepEqual(await kick(host, guest), {
      kicked: true,
      draw_reset: true,
    });
    const remaining = await client.query(
      api.secretSanta.getGameState,
      args(third),
    );
    assert.equal(remaining.participants.length, 2);
    assert.equal(remaining.status, "lobby");
    assert.equal(remaining.my_recipient, undefined);
    await assert.rejects(
      kick(host, guest),
      expectFeedback("That user is not a participant"),
    );
    await client.mutation(api.secretSanta.transferHost, {
      ...args(host),
      targetUserId: third.userId,
    });
    await assert.rejects(
      kick(third, host),
      expectFeedback("The room owner can't be kicked"),
    );
  },
);
