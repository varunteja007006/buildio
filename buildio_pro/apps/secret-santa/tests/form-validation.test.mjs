/* eslint-disable turbo/no-undeclared-env-vars -- TZ is changed only for the daylight-saving test. */
import assert from "node:assert/strict";
import process from "node:process";
import test from "node:test";

import {
  getDrawTimeError,
  getWishlistLinkError,
  localInputValue,
} from "../lib/form-validation.ts";

test("wishlist links allow optional HTTP(S) URLs and reject malformed links", () => {
  for (const value of [
    "",
    "  ",
    "https://example.com/gift?q=book",
    " http://example.com ",
  ]) {
    assert.equal(getWishlistLinkError(value), undefined);
  }
  for (const value of [
    "example.com",
    "https://",
    "https:example.com",
    "javascript:alert(1)",
    "ftp://example.com",
    "https://example.com/a b",
  ]) {
    assert.ok(getWishlistLinkError(value));
  }
});

test("draw schedule validates local dates and requires a future time", () => {
  const now = new Date(2026, 11, 10, 9, 0).getTime();
  assert.equal(getDrawTimeError("2026-12-11T09:30", now), undefined);
  for (const value of [
    "",
    "invalid",
    "2026-02-30T09:00",
    "2026-12-10T09:00",
    "2026-12-09T12:00",
  ]) {
    assert.ok(getDrawTimeError(value, now));
  }
  const date = new Date(2026, 11, 11, 9, 30);
  assert.equal(localInputValue(date), "2026-12-11T09:30");
});

test("nonexistent daylight-saving local times are rejected", () => {
  const original = process.env.TZ;
  try {
    process.env.TZ = "America/New_York";
    assert.ok(getDrawTimeError("2027-03-14T02:30", 0));
    assert.equal(getDrawTimeError("2027-03-14T03:30", 0), undefined);
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});
