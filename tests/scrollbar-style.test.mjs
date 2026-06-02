import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(new URL("../src/styles/global.css", import.meta.url), "utf8");

test("global styles hide scrollbars while preserving scrollable pages", () => {
  assert.match(css, /\*\s*\{[^}]*scrollbar-width:\s*none;[^}]*-ms-overflow-style:\s*none;[^}]*\}/s);
  assert.match(css, /\*\s*::-webkit-scrollbar\s*\{[^}]*display:\s*none;[^}]*width:\s*0;[^}]*height:\s*0;[^}]*\}/s);
  assert.match(css, /#scrollroot\s*\{[^}]*scrollbar-gutter:\s*auto\s*!important;[^}]*\}/s);
});
