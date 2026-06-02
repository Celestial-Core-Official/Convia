import assert from "node:assert/strict";
import test from "node:test";

import {
  countExploitStatuses,
  detectionState,
  matchesExploitFilters,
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
