import assert from "node:assert/strict";
import test from "node:test";

import { deleteAssignmentChat, sweep } from "../convex/santaRetention.ts";
import { setExchangeDate } from "../convex/secretSanta.ts";
import { cutoff, fixture, old, recent } from "./santa-retention-fixtures.mjs";

test("clearing a future exchange date keeps the current draw available", async (t) => {
  t.mock.method(Date, "now", () => recent);
  const { ctx, rows, runSweep } = fixture({
    active: {
      room_code: "A",
      ownerId: "active-guest",
      exchangeDate: "2027-01-01",
    },
  });
  rows.get("active-guest").user_token = "host";
  rows.get("active-member").userId = "active-guest";
  await setExchangeDate._handler(ctx, {
    roomCode: "A",
    userToken: "host",
    exchangeDate: null,
  });
  await runSweep();
  assert.equal(rows.get("active").lastExchangeActivityAt, recent);
  assert.ok(rows.has("active-assignment"));
  assert.ok(rows.has("active-wish"));
});

test("expires complete exchanges and orphan chat while protecting active rooms", async () => {
  const { ctx, insert, rows, runSweep } = fixture({
    expired: { exchangeDate: "2026-10-29" },
    fallback: {},
    missing: { hasRoom: false },
    noGame: { game: null },
    boundary: { exchangeDate: "2026-10-30" },
    exchangeDayEnd: { exchangeDate: "2026-10-31" },
    future: { exchangeDate: "2027-01-01" },
    recentDraw: { game: { drawn_at: recent } },
    oldScheduleStillPending: {
      game: { drawSchedule: { scheduledAt: old, jobId: "live-job" } },
    },
    recentFailure: { game: { drawScheduleFailure: { attemptedAt: recent } } },
    recentWish: { wishTime: recent },
    recentJoin: { memberTime: recent },
    recentActivity: { lastExchangeActivityAt: recent },
    legacyChat: { messageTime: recent },
  });
  insert("santa_room_messages", "recent-orphan", {
    assignment_id: "removed-assignment",
    created_at: recent,
  });
  await runSweep();
  await runSweep();

  assert.equal(rows.has("recent-orphan"), false);
  assert.equal(rows.get("legacyChat").lastExchangeActivityAt, recent);
  for (const id of ["expired", "fallback", "missing", "noGame", "boundary"]) {
    for (const suffix of ["assignment", "game", "message", "wish"]) {
      assert.equal(rows.has(`${id}-${suffix}`), false);
    }
    assert.ok(rows.has(`${id}-guest`));
    assert.ok(rows.has(`${id}-member`));
    assert.equal(rows.has(id), id !== "missing");
  }
  for (const id of [
    "future",
    "exchangeDayEnd",
    "recentDraw",
    "oldScheduleStillPending",
    "recentFailure",
    "recentWish",
    "recentJoin",
    "recentActivity",
    "legacyChat",
  ]) {
    for (const suffix of ["assignment", "game", "message", "wish"]) {
      assert.ok(rows.has(`${id}-${suffix}`));
    }
  }
  await deleteAssignmentChat._handler(ctx, {
    assignmentId: "future-assignment",
  });
  assert.ok(rows.has("future-message"));
});

test("removes a draw with its pairings and drains private chat across batches", async () => {
  const { ctx, insert, rows, scheduled, runSweep } = fixture({ expired: {} });
  insert("santa_room_assignments", "second-assignment", {
    room_id: "expired",
    santa_user_id: "second-guest",
    created_at: old,
  });
  for (let i = 0; i < 110; i++) {
    insert("santa_room_messages", `message-${i}`, {
      assignment_id: "second-assignment",
      created_at: old,
    });
  }

  await sweep._handler(ctx, { phase: "santa_room_games", cutoff });
  assert.equal(rows.has("expired-game"), false);
  assert.equal(rows.has("expired-assignment"), false);
  assert.equal(rows.has("second-assignment"), false);
  assert.ok(rows.has("message-109"));
  assert.equal(scheduled[1].name, "santaRetention:deleteAssignmentChat");
  await deleteAssignmentChat._handler(ctx, scheduled[1].args);
  assert.equal(rows.has("message-0"), false);
  assert.ok(rows.has("message-109"));
  await runSweep();
  assert.equal(rows.has("message-109"), false);
  assert.equal(rows.has("expired-wish"), false);
});
