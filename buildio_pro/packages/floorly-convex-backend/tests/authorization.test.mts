import assert from "node:assert/strict";
import test from "node:test";

import type { Id } from "../convex/_generated/dataModel.d.ts";
import type { QueryCtx } from "../convex/_generated/server.d.ts";
import {
  cleanText,
  requireMember,
  validateSessionId,
} from "../convex/helpers.ts";
import { canStand, getZone, SPAWN, validMove } from "../convex/map.ts";

const officeId = "office-a" as Id<"offices">;

function context({ authenticated = true, member = true } = {}) {
  const equalities: Array<[string, unknown]> = [];
  const index = {
    eq(field: string, value: unknown) {
      equalities.push([field, value]);
      return index;
    },
  };
  let table: string | undefined;
  const ctx = {
    auth: {
      getUserIdentity: async () =>
        authenticated ? { subject: "verified-auth-session" } : null,
    },
    runQuery: async () => ({ userId: "signed-in-user" }),
    db: {
      query(name: string) {
        table = name;
        return {
          withIndex(name: string, callback: (q: typeof index) => unknown) {
            assert.equal(name, "by_office_user");
            callback(index);
            return {
              unique: async () => (member ? { _id: "owned-membership" } : null),
            };
          },
        };
      },
    },
  } as unknown as QueryCtx;
  return { ctx, equalities, table: () => table };
}

test("anonymous callers are rejected before reading any membership", async () => {
  const mock = context({ authenticated: false });
  await assert.rejects(requireMember(mock.ctx, officeId), /Sign in/);
  assert.equal(mock.table(), undefined);
});

test("authenticated outsiders cannot access an office by knowing its id", async () => {
  const mock = context({ member: false });
  await assert.rejects(requireMember(mock.ctx, officeId), /not a member/);
  assert.deepEqual(mock.equalities, [
    ["officeId", officeId],
    ["userId", "signed-in-user"],
  ]);
});

test("membership lookup binds office scope to the user resolved from auth", async () => {
  const mock = context();
  const member = await requireMember(mock.ctx, officeId);
  assert.equal(member._id, "owned-membership");
  assert.equal(mock.table(), "memberships");
  assert.deepEqual(mock.equalities, [
    ["officeId", officeId],
    ["userId", "signed-in-user"],
  ]);
});

test("positions reject nonfinite coordinates, borders and furniture", () => {
  assert.equal(canStand(SPAWN), true);
  for (const p of [
    { x: NaN, y: 30 },
    { x: 30, y: Infinity },
    { x: -1, y: 80 },
    { x: 1100, y: 100 },
    { x: 120, y: 200 },
  ]) {
    assert.equal(canStand(p), false);
  }
});

test("movement cannot teleport or tunnel through a desk", () => {
  assert.equal(validMove(SPAWN, { x: 580, y: 610 }, 200), true);
  assert.equal(validMove(SPAWN, { x: 1000, y: 610 }, 200), false);
  assert.equal(validMove({ x: 50, y: 210 }, { x: 280, y: 210 }, 2000), false);
});

test("server voice zones match the office floor", () => {
  assert.equal(getZone(SPAWN), "floor");
  assert.equal(getZone({ x: 750, y: 100 }), "huddle");
  assert.equal(getZone({ x: 750, y: 550 }), "lounge");
});

test("batched movement can turn around a furniture corner without cutting through it", () => {
  assert.equal(validMove({ x: 260, y: 270 }, { x: 275, y: 255 }, 200), true);
  assert.equal(validMove({ x: 70, y: 210 }, { x: 280, y: 210 }, 2000), false);
});

test("text and session validation rejects empty, oversized and malformed input", () => {
  assert.equal(cleanText("  Hello team  ", "Message", 500), "Hello team");
  assert.throws(() => cleanText("  ", "Message", 500));
  assert.throws(() => cleanText("x".repeat(501), "Message", 500));
  assert.throws(() => validateSessionId("another-user"));
  assert.throws(() => validateSessionId("x".repeat(65)));
  assert.doesNotThrow(() =>
    validateSessionId("a5c6036b-1a74-45e9-9708-c7d72752fe4e"),
  );
});
