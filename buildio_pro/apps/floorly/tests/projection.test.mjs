import assert from "node:assert/strict";
import test from "node:test";

import { project, unproject, walk } from "../lib/game/projection.ts";
import { canStand, SPAWN } from "../lib/office-map.ts";

test("ground projection is reversible across the room", () => {
  for (const x of [0, 12.75, 560, 1120])
    for (const y of [0, 38.5, 610, 720]) {
      assert.deepEqual(unproject(project({ x, y })), { x, y });
    }
});
test("screen controls preserve logical speed and heading", () => {
  for (const [keys, x, y] of [
    [["right"], 1, 0],
    [["left"], -1, 0],
    [["up"], 0, -1],
    [["down"], 0, 1],
    [["up", "right"], 1, -1],
  ]) {
    const next = walk(SPAWN, new Set(keys), 0.04);
    assert.ok(
      Math.abs(Math.hypot(next.x - SPAWN.x, next.y - SPAWN.y) - 7.6) < 1e-9,
    );
    const a = project(SPAWN),
      b = project(next);
    assert.ok((b.x - a.x) * x + (b.y - a.y) * y > 0);
    assert.ok(Math.abs((b.x - a.x) * y - (b.y - a.y) * x) < 1e-9);
  }
  assert.deepEqual(walk(SPAWN, new Set(["left", "right"]), 0.05), SPAWN);
});
test("projected motion cannot jump through the desk after a stalled frame", () => {
  let p = { x: 175, y: 272 };
  for (let i = 0; i < 10; i++) {
    p = walk(p, new Set(["up"]), 1);
    assert.ok(canStand(p));
    assert.ok(p.y >= 264);
  }
});
