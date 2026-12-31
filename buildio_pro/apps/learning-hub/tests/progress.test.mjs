import assert from "node:assert/strict";
import test from "node:test";

import {
  completedCount,
  isModuleCompleted,
  mostRecentlyOpened,
  overallPercent,
  recentlyCompleted,
  sectionProgress,
} from "../lib/progress.ts";

const base = { openedAt: 1, updatedAt: 1 };

test("overallPercent counts completed rows and clamps empty totals", () => {
  const rows = [
    { ...base, moduleId: "a", status: "completed", completedAt: 5 },
    { ...base, moduleId: "b", status: "in_progress" },
  ];
  assert.equal(overallPercent(rows, 2), 50);
  assert.equal(overallPercent(rows, 4), 25);
  assert.equal(overallPercent([], 0), 0);
  assert.equal(overallPercent(rows, 0), 0);
});

test("completedCount only includes completed status", () => {
  const rows = [
    { ...base, moduleId: "a", status: "completed", completedAt: 1 },
    { ...base, moduleId: "b", status: "completed", completedAt: 2 },
    { ...base, moduleId: "c", status: "in_progress" },
  ];
  assert.equal(completedCount(rows), 2);
  assert.equal(completedCount([]), 0);
});

test("sectionProgress scopes to the given module ids", () => {
  const rows = [
    { ...base, moduleId: "a", status: "completed", completedAt: 1 },
    { ...base, moduleId: "b", status: "in_progress" },
    { ...base, moduleId: "zzz", status: "completed", completedAt: 1 },
  ];
  assert.deepEqual(sectionProgress(rows, ["a", "b"]), {
    completed: 1,
    total: 2,
    percent: 50,
  });
  assert.deepEqual(sectionProgress(rows, []), {
    completed: 0,
    total: 0,
    percent: 0,
  });
});

test("mostRecentlyOpened picks the newest openedAt row", () => {
  const rows = [
    { ...base, moduleId: "old", status: "in_progress", openedAt: 10 },
    { ...base, moduleId: "new", status: "in_progress", openedAt: 90 },
    { ...base, moduleId: "mid", status: "in_progress", openedAt: 40 },
  ];
  assert.equal(mostRecentlyOpened(rows)?.moduleId, "new");
  assert.equal(mostRecentlyOpened([]), null);
});

test("recentlyCompleted sorts by completedAt desc and drops in-progress", () => {
  const rows = [
    { ...base, moduleId: "old", status: "completed", completedAt: 10 },
    { ...base, moduleId: "newest", status: "completed", completedAt: 30 },
    { ...base, moduleId: "mid", status: "completed", completedAt: 20 },
    { ...base, moduleId: "active", status: "in_progress" },
  ];
  assert.deepEqual(recentlyCompleted(rows).map((row) => row.moduleId), [
    "newest",
    "mid",
    "old",
  ]);
  assert.deepEqual(recentlyCompleted(rows, 2).map((row) => row.moduleId), [
    "newest",
    "mid",
  ]);
  assert.deepEqual(recentlyCompleted([]), []);
});

test("isModuleCompleted is false for missing or in-progress rows", () => {
  const rows = [{ ...base, moduleId: "a", status: "completed", completedAt: 1 }];
  assert.equal(isModuleCompleted(rows, "a"), true);
  assert.equal(isModuleCompleted(rows, "b"), false);
  assert.equal(isModuleCompleted([], "a"), false);
});
