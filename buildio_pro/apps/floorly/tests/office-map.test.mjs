import assert from "node:assert/strict";
import test from "node:test";

import {
  canStand as serverCanStand,
  getZone as serverGetZone,
} from "../../../packages/floorly-convex-backend/convex/map.ts";
import { canStand, getZone, SPAWN } from "../lib/office-map.ts";

test("spawn is walkable and office edges/furniture block movement", () => {
  assert.equal(canStand(SPAWN), true);
  for (const point of [
    { x: -1, y: 100 },
    { x: 1100, y: 100 },
    { x: 120, y: 200 },
    { x: 800, y: 150 },
  ]) {
    assert.equal(canStand(point), false);
  }
});

test("frontend and backend agree on collision geometry and conversation areas", () => {
  for (let x = 0; x <= 1140; x += 10) {
    for (let y = 0; y <= 740; y += 10) {
      const point = { x, y };
      assert.equal(
        canStand(point),
        serverCanStand(point),
        `collision at ${x},${y}`,
      );
      assert.equal(getZone(point), serverGetZone(point), `zone at ${x},${y}`);
    }
  }
});
