import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const statusSource = readFileSync(new URL("../src/pages/Status.jsx", import.meta.url), "utf8");

test("status page uses the WEAO live status feed rather than catalog status", () => {
  assert.match(statusSource, /WhatExploitsAreOnline|WEAO/);
  assert.match(statusSource, /\/api\/status/);
  assert.match(statusSource, /countExploitStatuses/);
  assert.doesNotMatch(statusSource, /Product availability comes from the store catalog/);
});
