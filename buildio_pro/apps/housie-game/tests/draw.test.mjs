import assert from "node:assert/strict";
import test from "node:test";

import {
  drawHousieNumber,
  HOUSIE_INTERVALS,
  validateHousieNumbers,
} from "../../../packages/games-convex-backend/convex/lib/housieDraw.ts";

test("draws each number once, preserves prior calls, and stops at 100", () => {
  let numbers = [23, 5, 71];
  for (let count = numbers.length; count < 100; count++) {
    const next = drawHousieNumber(numbers);
    assert.deepEqual(next.slice(0, -1), numbers);
    assert.equal(next.length, count + 1);
    validateHousieNumbers(next);
    numbers = next;
  }
  assert.deepEqual(
    [...numbers].sort((a, b) => a - b),
    Array.from({ length: 100 }, (_, i) => i + 1),
  );
  assert.deepEqual(drawHousieNumber(numbers), numbers);
  assert.deepEqual(HOUSIE_INTERVALS, [30, 90, 150, 210]);
});

test("rejects invalid restored or shared histories", () => {
  for (const numbers of [
    [0],
    [101],
    [2, 2],
    [1.5],
    [NaN],
    ["3"],
    Array(101).fill(1),
  ]) {
    assert.throws(() => validateHousieNumbers(numbers));
  }
  validateHousieNumbers([]);
  validateHousieNumbers([100, 1]);
});
