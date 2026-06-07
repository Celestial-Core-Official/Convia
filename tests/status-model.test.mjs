import assert from "node:assert/strict";
import test from "node:test";

import {
  countExploitStatuses,
  countProductStatuses,
  detectionState,
  exploitSortRank,
  matchesProductStatusFilters,
  matchesExploitFilters,
  productStatusView,
  updateState,
} from "../src/lib/status-model.js";

test("detected and update status are independent WEAO states", () => {
  const detectedWorking = { title: "A", detected: true, updateStatus: true };
  const undetectedOutdated = { title: "B", detected: false, updateStatus: false };

  assert.equal(detectionState(detectedWorking), "detected");
  assert.equal(updateState(detectedWorking), "working");
  assert.equal(detectionState(undetectedOutdated), "undetected");
  assert.equal(updateState(undetectedOutdated), "not_updated");
});

test("filters can independently select detection and update states", () => {
  const rows = [
    { title: "Working Clean", detected: false, updateStatus: true },
    { title: "Working Detected", detected: true, updateStatus: true },
    { title: "Clean Outdated", detected: false, updateStatus: false },
  ];

  assert.deepEqual(
    rows.filter((row) => matchesExploitFilters(row, { detection: "undetected", update: "all", freeOnly: false, query: "" })).map((row) => row.title),
    ["Working Clean", "Clean Outdated"]
  );
  assert.deepEqual(
    rows.filter((row) => matchesExploitFilters(row, { detection: "all", update: "working", freeOnly: false, query: "" })).map((row) => row.title),
    ["Working Clean", "Working Detected"]
  );
});

test("counts expose Detected/Undetected separately from Working/Not updated", () => {
  const counts = countExploitStatuses([
    { detected: false, updateStatus: true, free: true },
    { detected: true, updateStatus: true, free: false },
    { detected: false, updateStatus: false, free: false },
  ]);

  assert.deepEqual(counts, {
    all: 3,
    detected: 1,
    undetected: 2,
    working: 2,
    notUpdated: 1,
    free: 1,
  });
});

test("exploit sorting prioritizes update state before detection state", () => {
  const rows = [
    { title: "Clean Outdated", detected: false, updateStatus: false },
    { title: "Working Detected", detected: true, updateStatus: true },
    { title: "Working Clean", detected: false, updateStatus: true },
  ];

  assert.deepEqual(
    [...rows].sort((a, b) => exploitSortRank(a) - exploitSortRank(b)).map((row) => row.title),
    ["Working Clean", "Working Detected", "Clean Outdated"]
  );
});

test("product status counts exclude manually hidden products", () => {
  const counts = countProductStatuses([
    { id: "a", status: "ok", visible: true },
    { id: "b", status: "warn", visible: true },
    { id: "c", status: "down", visible: true },
    { id: "hidden", status: "down", visible: false },
  ]);

  assert.deepEqual(counts, {
    all: 3,
    ok: 1,
    warn: 1,
    down: 1,
  });
});

test("product status filters match status, universal platform, and query", () => {
  const product = {
    name: "Velocity",
    tagline: "Fast executor",
    tier: "Premium",
    status: "ok",
    platform: ["Windows", "macOS", "Android", "iOS"],
  };

  assert.equal(matchesProductStatusFilters(product, { status: "ok", platform: "Universal", query: "velo" }), true);
  assert.equal(matchesProductStatusFilters(product, { status: "down", platform: "Universal", query: "velo" }), false);
  assert.equal(matchesProductStatusFilters({ ...product, visible: false }, { status: "all", platform: "All", query: "" }), false);
});

test("linked product status derives from update state before optional detection state", () => {
  const product = { status: "linked", statusLabel: "Linked", metadata: { statusLink: "Velocity" } };

  assert.deepEqual(productStatusView(product, [{ title: "Velocity", detected: false, updateStatus: true }]), {
    status: "ok",
    label: "Updated",
  });
  assert.deepEqual(productStatusView(product, [{ title: "Velocity", detected: false, updateStatus: false }]), {
    status: "warn",
    label: "Not updated",
  });
  assert.deepEqual(productStatusView(product, [{ title: "Velocity", detected: true, updateStatus: true }]), {
    status: "ok",
    label: "Updated",
  });
});
