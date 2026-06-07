import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const settingsSource = readFileSync(new URL("../src/dashboard/sections/Settings.jsx", import.meta.url), "utf8");

test("settings page does not expose danger zone actions", () => {
  assert.doesNotMatch(settingsSource, /Danger zone/);
  assert.doesNotMatch(settingsSource, /Reset customizations/);
  assert.doesNotMatch(settingsSource, /Purge key database/);
});
