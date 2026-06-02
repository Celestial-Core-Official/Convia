import assert from "node:assert/strict";
import test from "node:test";

import {
  accountRouteMode,
  dashboardRouteMode,
} from "../src/app/auth-model.js";

test("account waits while auth is still being checked", () => {
  assert.equal(accountRouteMode({ authStatus: "checking", storeStatus: "ready" }), "checking");
});

test("account waits for private store data after sign-in", () => {
  assert.equal(accountRouteMode({ authStatus: "signed_in", storeStatus: "loading" }), "checking");
});

test("account shows login only after auth is known signed out", () => {
  assert.equal(accountRouteMode({ authStatus: "signed_out", storeStatus: "ready" }), "login");
});

test("account shows customer dashboard after signed-in store is ready", () => {
  assert.equal(accountRouteMode({ authStatus: "signed_in", storeStatus: "ready" }), "account");
});

test("dashboard stays neutral while auth or store is loading", () => {
  assert.equal(dashboardRouteMode({ authStatus: "checking", storeStatus: "ready", isAdmin: false }), "checking");
  assert.equal(dashboardRouteMode({ authStatus: "signed_in", storeStatus: "loading", isAdmin: false }), "checking");
});

test("dashboard only opens for admins after checks finish", () => {
  assert.equal(dashboardRouteMode({ authStatus: "signed_in", storeStatus: "ready", isAdmin: true }), "dashboard");
  assert.equal(dashboardRouteMode({ authStatus: "signed_in", storeStatus: "ready", isAdmin: false }), "not_found");
  assert.equal(dashboardRouteMode({ authStatus: "signed_out", storeStatus: "ready", isAdmin: false }), "not_found");
});
