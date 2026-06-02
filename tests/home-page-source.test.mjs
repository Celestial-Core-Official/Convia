import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const homeSource = readFileSync(new URL("../src/pages/Home.jsx", import.meta.url), "utf8");

test("home hides the FAQ section when there are no FAQ entries", () => {
  assert.match(homeSource, /const\s+faqItems\s*=\s*Array\.isArray\(FAQ\)\s*\?\s*FAQ\s*:\s*\[\]/);
  assert.match(homeSource, /\{faqItems\.length\s*>\s*0\s*&&\s*\(/);
  assert.doesNotMatch(homeSource, /\bFAQ\.map\(/);
});
