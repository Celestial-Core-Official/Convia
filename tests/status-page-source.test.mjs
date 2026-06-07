import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const statusSource = readFileSync(new URL("../src/pages/Status.jsx", import.meta.url), "utf8");
const productEditorSource = readFileSync(new URL("../src/dashboard/sections/Products.jsx", import.meta.url), "utf8");

test("status page uses the WEAO live status feed rather than catalog status", () => {
  assert.match(statusSource, /WhatExploitsAreOnline|WEAO/);
  assert.match(statusSource, /\/api\/status/);
  assert.match(statusSource, /countExploitStatuses/);
  assert.doesNotMatch(statusSource, /Product availability comes from the store catalog/);
});

test("status page uses dropdown controls instead of segmented status buttons", () => {
  assert.match(statusSource, /className="st-select"/);
  assert.doesNotMatch(statusSource, /className=\{`seg-btn/);
  assert.doesNotMatch(statusSource, /setUpdateFilter\("working"\)/);
});

test("product editor uses a dropdown status selector instead of preset status buttons", () => {
  assert.match(productEditorSource, /className=\{`prd-statusselect/);
  assert.doesNotMatch(productEditorSource, /className="prd-statusgroup"/);
  assert.doesNotMatch(productEditorSource, /STATUS_PRESETS\.map\(\(o\) => \(\s*<button/s);
});
