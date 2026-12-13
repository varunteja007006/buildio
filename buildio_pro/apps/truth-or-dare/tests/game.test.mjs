import assert from "node:assert/strict";
import test from "node:test";

import { spinRotation } from "../lib/game.ts";

test("bottle can stop anywhere around the full circle without fixed player slots", () => {
  for (const previous of [0, 127.5, 2070, 6543.21]) {
    for (const random of [0, 0.0314159, 0.1234567, 0.25, 0.5, 0.75, 0.999999]) {
      const rotation = spinRotation(previous, random);
      assert.ok(rotation >= previous + 1800);
      assert.ok(rotation < previous + 2160);
      assert.ok(Math.abs((rotation % 360) - random * 360) < 0.00001);
    }
  }
  assert.notEqual((spinRotation(0, 0.1234567) % 360) % 36, 0);
});

test("all directions remain reachable across consecutive spins", () => {
  let rotation = 0;
  for (let degree = 0; degree < 360; degree++) {
    rotation = spinRotation(rotation, (degree + 0.25) / 360);
    assert.ok(Math.abs((rotation % 360) - (degree + 0.25)) < 0.00001);
  }
});
