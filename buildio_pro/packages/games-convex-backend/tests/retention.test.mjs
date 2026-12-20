import assert from "node:assert/strict";
import test from "node:test";

import {
  clearStoriesAndPoints,
  deleteLegacyScribbleLines,
  deleteOldScribbleLines,
  deleteOldScribbleMatches,
  deleteOldTeamReactions,
  deleteStaleStories,
  deleteStoryVotes,
} from "../convex/cleanup.ts";
import { captureStoryPoint } from "../convex/storyPoints.ts";

const hour = 60 * 60 * 1000;
const day = 24 * hour;
const now = 50 * day;

function fixture(t, tables, presence = {}) {
  t.mock.method(Date, "now", () => now);
  const scheduled = [];
  const rows = Object.values(tables).flat();
  const deleted = new Set();
  const ctx = {
    db: {
      get: async (id) => rows.find((row) => row._id === id && !deleted.has(id)),
      delete: async (id) => deleted.add(id),
      patch: async (id, patch) => Object.assign(await ctx.db.get(id), patch),
      query: (table) => ({
        withIndex: (_, apply) => {
          const conditions = [];
          const range = {
            eq(field, value) {
              conditions.push((row) => row[field] === value);
              return range;
            },
            lt(field, value) {
              conditions.push(
                (row) => row[field] === undefined || row[field] < value,
              );
              return range;
            },
            gt(field, value) {
              conditions.push(
                (row) =>
                  row[field] !== undefined &&
                  (value === undefined || row[field] > value),
              );
              return range;
            },
          };
          apply(range);
          const matching = (tables[table] ?? []).filter(
            (row) =>
              !deleted.has(row._id) &&
              conditions.every((condition) => condition(row)),
          );
          return {
            take: async (limit) => matching.slice(0, limit),
            first: async () => matching[0] ?? null,
            unique: async () => matching[0] ?? null,
            paginate: async ({ numItems }) => ({
              page: matching.slice(0, numItems),
              isDone: matching.length <= numItems,
            }),
          };
        },
      }),
    },
    runQuery: async (_, { roomId }) => presence[roomId] ?? [],
    scheduler: {
      runAfter: async (_, ref, args) => scheduled.push({ ref, args }),
    },
  };
  return { ctx, deleted, scheduled };
}

test("poker abandonment protects online guests, recent disconnects, and legacy stories", async (t) => {
  const old = now - 3 * hour;
  const stories = [
    { _id: "online", roomId: "a", status: "started", last_activity_at: old },
    { _id: "offline", roomId: "b", status: "started", last_activity_at: old },
    { _id: "legacy", roomId: "c", status: "started" },
    { _id: "idle", roomId: "d", status: "started", last_activity_at: old },
    {
      _id: "recent",
      roomId: "e",
      status: "started",
      last_activity_at: now - hour,
    },
  ];
  const { ctx, deleted, scheduled } = fixture(
    t,
    { poker_stories: stories },
    {
      a: [{ online: true }],
      b: [{ online: false, lastDisconnected: now - hour }],
    },
  );

  await deleteStaleStories._handler(ctx, {});
  await deleteStaleStories._handler(ctx, {});
  assert.deepEqual([...deleted], ["idle"]);
  assert.equal(stories[0].last_activity_at, now);
  assert.equal(stories[1].last_activity_at, now - hour);
  assert.equal(stories[2].last_activity_at, now);
  assert.deepEqual(
    scheduled.map(({ args }) => args),
    [{ storyId: "idle" }],
  );
});

test("changing an existing vote refreshes its story's activity", async (t) => {
  const old = now - 3 * hour;
  const story = {
    _id: "story",
    roomId: "room",
    status: "started",
    last_activity_at: old,
  };
  const vote = {
    _id: "vote",
    storyId: "story",
    userId: "guest",
    story_point: 3,
    created_at: old,
  };
  const { ctx, deleted } = fixture(t, {
    poker_guests: [{ _id: "guest", user_token: "token" }],
    poker_room_members: [
      { _id: "membership", roomId: "room", userId: "guest" },
    ],
    poker_stories: [story],
    poker_story_points: [vote],
  });

  const result = await captureStoryPoint._handler(ctx, {
    storyId: "story",
    storypoint: 5,
    token: "token",
  });
  await deleteStaleStories._handler(ctx, {});
  assert.equal(result.success, true);
  assert.equal(vote.story_point, 5);
  assert.equal(vote.created_at, old);
  assert.equal(story.last_activity_at, now);
  assert.equal(deleted.size, 0);
});

test("poker results expire from completion and vote cleanup drains bounded batches", async (t) => {
  const stories = [
    { _id: "expired", status: "completed", completed_at: now - 8 * day },
    {
      _id: "recent",
      status: "completed",
      created_at: now - 20 * day,
      completed_at: now - day,
    },
    { _id: "legacy", status: "completed", created_at: now - 20 * day },
  ];
  const votes = Array.from({ length: 201 }, (_, index) => ({
    _id: "vote-" + index,
    storyId: "expired",
  })).concat({ _id: "retained", storyId: "recent" });
  const { ctx, deleted, scheduled } = fixture(t, {
    poker_stories: stories,
    poker_story_points: votes,
  });
  await clearStoriesAndPoints._handler(ctx, {});
  assert.deepEqual([...deleted], ["expired"]);
  assert.equal(stories[2].completed_at, now);
  await deleteStoryVotes._handler(ctx, scheduled[0].args);
  assert.equal(deleted.size, 201);
  await deleteStoryVotes._handler(ctx, scheduled[1].args);
  await deleteStoryVotes._handler(ctx, { storyId: "recent" });
  assert.equal(deleted.size, 202);
  assert.equal(deleted.has("retained"), false);
});

test("poker reactions expire from insertion time, including untimestamped rows", async (t) => {
  const { ctx, deleted } = fixture(t, {
    poker_reactions: [
      { _id: "old", _creationTime: now - 2 * hour, created_at: now - 2 * hour },
      { _id: "new", _creationTime: now - hour / 2, created_at: now - hour / 2 },
      { _id: "legacy-old", _creationTime: now - 2 * hour },
      { _id: "legacy-new", _creationTime: now - hour / 2 },
    ],
  });
  await deleteOldTeamReactions._handler(ctx, {});
  assert.deepEqual([...deleted], ["old", "legacy-old"]);
});

test("scribble ages out finished scores without deleting live matches or their active canvas", async (t) => {
  const old = now - 8 * day;
  const match = {
    roomId: "r",
    canvasId: "current",
    phase: "drawing",
    endsAt: old,
  };
  const line = { roomId: "r", _creationTime: old, created_at: old };
  const { ctx, deleted } = fixture(t, {
    scribble_room_matches: [
      { ...match, _id: "active" },
      {
        ...match,
        _id: "expired",
        roomId: "x",
        phase: "finished",
        scores: { guest: 1 },
      },
      {
        ...match,
        _id: "recent",
        roomId: "y",
        phase: "finished",
        endsAt: now - day,
      },
    ],
    scribble_strokes: [
      { ...line, _id: "active-stroke", canvasId: "current" },
      { ...line, _id: "old-stroke", canvasId: "past" },
      {
        ...line,
        _id: "updated-stroke",
        canvasId: "past",
        updated_at: now - hour,
      },
      {
        ...line,
        _id: "legacy-active",
        created_at: undefined,
        canvasId: "current",
      },
      { ...line, _id: "legacy-old", created_at: undefined, canvasId: "past" },
    ],
  });
  await deleteOldScribbleMatches._handler(ctx, {});
  await deleteOldScribbleLines._handler(ctx, {});
  await deleteLegacyScribbleLines._handler(ctx, {});
  assert.deepEqual([...deleted], ["expired", "old-stroke", "legacy-old"]);
});
