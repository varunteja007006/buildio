import assert from "node:assert/strict";
import test from "node:test";

import { completedByNewVote } from "./all-voted-transition.ts";

test("only a new vote that completes the online voter set triggers the cue", () => {
  assert.equal(
    completedByNewVote(null, { complete: true, voters: new Set(["a"]) }),
    false,
  );
  assert.equal(
    completedByNewVote(
      { complete: false, voters: new Set(["a"]) },
      { complete: true, voters: new Set(["a", "b"]) },
    ),
    true,
  );
  assert.equal(
    completedByNewVote(
      { complete: false, voters: new Set(["a"]) },
      { complete: true, voters: new Set(["a"]) },
    ),
    false,
  );
});
