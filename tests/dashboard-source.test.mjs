import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const dashboardSource = readFileSync(new URL("../src/dashboard/Dashboard.jsx", import.meta.url), "utf8");

test("dashboard shell mirrors backend role tab access", () => {
  assert.match(dashboardSource, /if \(role === "Admin"\) return section !== "settings";/);
  assert.match(dashboardSource, /if \(role === "Support"\) return section === "tickets";/);
});
