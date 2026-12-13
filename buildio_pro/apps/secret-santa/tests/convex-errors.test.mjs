import assert from "node:assert/strict";
import test from "node:test";

import { ConvexError } from "convex/values";

import { getErrorMessage } from "../../../packages/game-ui/src/lib/convex-errors.ts";

test("uses ConvexError string data without JSON or production details", () => {
  const error = new ConvexError("This item is already removed");
  error.message = "[CONVEX M(api.remove)] [Request ID: abc123] Server Error";
  assert.equal(
    getErrorMessage(error, "Fallback"),
    "This item is already removed",
  );
});

test("uses the fallback for redacted production server errors", () => {
  for (const message of [
    "[CONVEX M(api.remove)] [Request ID: abc123] Server Error",
    "[CONVEX Q(api.read)] [Request ID: abc123] Server Error\n  Called by client",
    "[CONVEX A(api.action)] [Request ID: abc123] Server Error",
    "[Request ID: abc123] Server Error",
    "Server Error",
  ]) {
    assert.equal(
      getErrorMessage(new Error(message), "Could not remove item"),
      "Could not remove item",
      message,
    );
  }
});

test("extracts a useful development Convex error", () => {
  assert.equal(
    getErrorMessage(
      new Error(
        "[CONVEX M(api.remove)] [Request ID: abc123] Server Error\nUncaught Error: This item is already removed\n at handler (convex/remove.ts:4:2)",
      ),
      "Fallback",
    ),
    "This item is already removed",
  );
});

test("returns ordinary errors and falls back for non-errors", () => {
  assert.equal(
    getErrorMessage(new Error("Network unavailable"), "Fallback"),
    "Network unavailable",
  );
  assert.equal(getErrorMessage({ message: "ignored" }, "Fallback"), "Fallback");
});
