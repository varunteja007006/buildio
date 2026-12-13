import assert from "node:assert/strict";
import test from "node:test";

import { currencyForLocale } from "../lib/currency.ts";
import { formatMoney } from "../lib/money.ts";

test("groups money by currency while preserving exact cents", () => {
  assert.equal(formatMoney(12500000, "₹"), "₹1,25,000.00");
  for (const currency of ["$", "€", "£", "¥"]) {
    assert.equal(formatMoney(12500001, currency), `${currency}125,000.01`);
    assert.equal(formatMoney(-12500001, currency), `-${currency}125,000.01`);
  }
  assert.equal(formatMoney(0, "₹"), "₹0.00");
  assert.equal(formatMoney(-12500001, "₹"), "-₹1,25,000.01");
  assert.equal(
    formatMoney(Number.MAX_SAFE_INTEGER, "₹"),
    "₹9,00,71,99,25,47,409.91",
  );
});

test("prefers Indian browser time zones over the browser locale", () => {
  assert.equal(currencyForLocale("en-US", "Asia/Kolkata"), "₹");
  assert.equal(currencyForLocale("en-US", "Asia/Calcutta"), "₹");
});

test("falls back to locale currency for other or unavailable time zones", () => {
  for (const timeZone of ["America/New_York", "Invalid/Zone", "", undefined]) {
    assert.equal(currencyForLocale("en-GB", timeZone), "£");
    assert.equal(currencyForLocale("en-US", timeZone), "$");
  }
});

test("suggests a supported currency from the browser locale, with a dollar fallback", () => {
  for (const [locale, expected] of [
    ["en-IN", "₹"],
    ["hi", "₹"],
    ["en-GB", "£"],
    ["ja-JP", "¥"],
    ["zh-CN", "¥"],
    ["de-DE", "€"],
    ["bg-BG", "€"],
    ["fr-CH", "$"],
    ["en-US", "$"],
    ["en", "$"],
    ["", "$"],
    ["not_a_locale", "$"],
  ]) {
    assert.equal(currencyForLocale(locale), expected, locale);
  }
});
