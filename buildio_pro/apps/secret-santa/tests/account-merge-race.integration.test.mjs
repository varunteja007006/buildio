import assert from "node:assert/strict";
import { test } from "node:test";

import { api } from "../../../packages/games-convex-backend/convex/_generated/api.js";
import { fixtures, options } from "./account-merge-fixtures.mjs";

test(
  "confirmed destination, guest credentials and concurrent requests isolate account merges",
  options,
  async () => {
    const { guest, google, room, state, source, merge } = fixtures();
    const [from, unrelated, first, second] = await Promise.all([
      guest("Guest source"),
      guest("Other guest"),
      google("First Google"),
      google("Second Google"),
    ]);
    const code = await room(from, "Guest merge race");
    assert.equal(
      (await from.client.query(api.santaAccountMerge.preview, source(from)))
        .status,
      "unavailable",
    );
    assert.equal(
      (await merge(from, first, { guestToken: "bad token" })).status,
      "unavailable",
    );
    assert.equal(
      (await merge(from, first, { sourceId: unrelated.userId })).status,
      "unavailable",
    );
    assert.equal(
      (await merge(from, first, { destinationId: second.userId })).status,
      "unavailable",
    );
    assert.equal((await merge(first, second)).status, "unavailable");

    const targets = [first, second];
    const results = await Promise.all(targets.map((to) => merge(from, to)));
    assert.deepEqual(results.map(({ status }) => status).sort(), [
      "completed",
      "unavailable",
    ]);
    const winner =
      targets[results.findIndex((result) => result.status === "completed")];
    const loser = targets.find((to) => to !== winner);
    assert.equal((await state(winner, code)).room.ownerId, winner.userId);
    assert.equal((await state(loser, code)).success, false);
    assert.equal((await merge(from, winner)).status, "completed");
    assert.equal((await merge(from, loser)).status, "unavailable");
  },
);

test(
  "a concurrent draw either blocks the merge or sees the deduplicated roster",
  options,
  async () => {
    const { guest, google, creds, room, join, state, merge } = fixtures();
    const from = await guest("Guest draw racer");
    const to = await google("Google draw racer");
    const code = await room(to, "Concurrent draw");
    await join(from, code);

    const [merged, draw] = await Promise.all([
      merge(from, to),
      to.client.mutation(api.secretSanta.runDraw, creds(to, code), {
        skipQueue: true,
      }),
    ]);
    const after = await state(to, code);
    if (merged.status === "blocked") {
      assert.equal(merged.rooms[0].reason, "drawnOverlap");
      assert.equal(draw.success, true);
      assert.equal(after.status, "drawn");
      assert.equal(after.my_recipient.user_id, from.userId);
    } else {
      assert.equal(merged.status, "completed");
      assert.equal(draw.success, false);
      assert.equal(after.status, "lobby");
      assert.deepEqual(
        after.participants.map(({ user_id }) => user_id),
        [to.userId],
      );
    }
  },
);

test(
  "a guest over the transaction room limit keeps ownership of all rooms",
  options,
  async () => {
    const { guest, google, room, state, source, merge } = fixtures();
    const from = await guest("Guest with many rooms");
    const to = await google("New account");
    const codes = [];
    for (let i = 0; i < 151; i++) {
      codes.push(await room(from, `Room ${i + 1}`));
    }
    const preview = await to.client.query(
      api.santaAccountMerge.preview,
      source(from),
    );
    assert.equal(preview.status, "oversized");
    assert.equal((await merge(from, to)).status, "oversized");
    assert.equal((await state(from, codes[0])).room.ownerId, from.userId);
    assert.equal((await state(from, codes.at(-1))).room.ownerId, from.userId);
    assert.equal((await state(to, codes[0])).success, false);
  },
);
