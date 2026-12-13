import assert from "node:assert/strict";
import test from "node:test";

import { shareLink } from "../src/lib/share.ts";

test("share links natively, fall back to copy, and leave cancellation alone", async (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "navigator", original);
    else delete globalThis.navigator;
  });
  const url = "https://example.com/room/abc";
  const copied = [];
  const shared = [];
  const browser = {
    clipboard: { writeText: async (text) => copied.push(text) },
    share: async (data) => shared.push(data),
  };
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: browser,
  });

  assert.equal(await shareLink(url, "Room"), "shared");
  assert.deepEqual(shared, [{ url, title: "Room" }]);
  assert.deepEqual(copied, []);

  browser.canShare = () => false;
  assert.equal(await shareLink(url), "copied");
  assert.deepEqual(copied, [url]);
  assert.equal(shared.length, 1);

  delete browser.canShare;
  browser.share = async () => {
    throw new DOMException("Cancelled", "AbortError");
  };
  assert.equal(await shareLink(url), "cancelled");
  assert.equal(copied.length, 1);

  browser.share = async () => {
    throw new DOMException("Blocked", "NotAllowedError");
  };
  assert.equal(await shareLink(url), "copied");
  assert.equal(copied.length, 2);

  delete browser.share;
  assert.equal(await shareLink(url), "copied");
  assert.equal(copied.length, 3);

  browser.clipboard.writeText = async () => {
    throw new Error("Clipboard unavailable");
  };
  await assert.rejects(shareLink(url), /Clipboard unavailable/);
});
