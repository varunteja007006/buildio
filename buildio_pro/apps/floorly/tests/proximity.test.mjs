import assert from "node:assert/strict";
import test from "node:test";

import { listeningVolume } from "../lib/proximity.ts";

const self = {
  id: "a",
  name: "Alex",
  color: "mint",
  zone: "floor",
  x: 500,
  y: 500,
};
const colleague = { ...self, id: "b", x: 620 };

test("voice fades with distance and stops at the listening radius", () => {
  assert.equal(listeningVolume(self, { ...colleague, x: 500 }), 1);
  assert.equal(listeningVolume(self, colleague), 0.5);
  assert.equal(listeningVolume(self, { ...colleague, x: 740 }), 0);
  assert.equal(listeningVolume(self, { ...colleague, x: 900 }), 0);
});

test("never play self, absent colleagues, or people in another area", () => {
  assert.equal(listeningVolume(self, self), 0);
  assert.equal(listeningVolume(self, undefined), 0);
  assert.equal(
    listeningVolume(self, { ...colleague, x: 500, zone: "huddle" }),
    0,
  );
});
