import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(new URL("../src/styles/global.css", import.meta.url), "utf8");
const appSource = readFileSync(new URL("../src/app/App.jsx", import.meta.url), "utf8");

test("decorative violet glows render as local smooth gradients", () => {
  assert.match(css, /\.glow-violet\s*\{[^}]*position:\s*absolute;[^}]*z-index:\s*0;[^}]*radial-gradient\(closest-side,[^}]*filter:\s*none;[^}]*\}/s);
  assert.doesNotMatch(css, /\.glow-violet\s*\{[^}]*position:\s*fixed/s);
  assert.doesNotMatch(css, /\.glow-violet\s*\{[^}]*blur\(/s);
});

test("ambient app glows avoid edge-anchored clipping", () => {
  assert.doesNotMatch(appSource, /radial-gradient\(44% 48% at 82% 8%/);
  assert.doesNotMatch(appSource, /radial-gradient\(560px circle at var\(--ck-cursor-x\) var\(--ck-cursor-y\)/);
  assert.match(appSource, /#scrollroot \.ck-bg-mesh \{ background: radial-gradient\(720px 540px at 62% 28%/);
  assert.match(appSource, /#scrollroot \.ck-follow-glow \{ background: radial-gradient\(680px 520px at 58% 24%/);
  assert.match(appSource, /const clampCursor = React\.useCallback/);
});
