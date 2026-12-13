import assert from "node:assert/strict";
import test from "node:test";

import { estimateGameMinutes } from "../lib/game-duration.mjs";

test("duration includes every player's turns and 3.5-second reveals", () => {
  assert.equal(estimateGameMinutes(4, 2, 120), 17);
  assert.equal(estimateGameMinutes(2, 1, 30), 2);
  assert.equal(estimateGameMinutes(10, 20, 300), 1012);
});

test("duration waits for enough players and valid settings", () => {
  for (const args of [
    [1, 1, 120],
    [2, 0, 120],
    [2, 21, 120],
    [2, 1.5, 120],
    [2, 1, NaN],
    [2, 1, 301],
  ]) {
    assert.equal(estimateGameMinutes(...args), null);
  }
});
