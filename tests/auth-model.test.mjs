import assert from "node:assert/strict";
import test from "node:test";

import {
  accountRouteMode,
  dashboardRouteMode,
  privateStoreRouteStatus,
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

test("private routes only block on the first store load", () => {
  assert.equal(privateStoreRouteStatus({ revalidating: true, hasLoadedStore: false }), "loading");
  assert.equal(privateStoreRouteStatus({ revalidating: true, hasLoadedStore: true }), "ready");
  assert.equal(privateStoreRouteStatus({ revalidating: false, hasLoadedStore: false }), "ready");
});

test("account remains visible during background store refresh", () => {
  const storeStatus = privateStoreRouteStatus({ revalidating: true, hasLoadedStore: true });
  assert.equal(accountRouteMode({ authStatus: "signed_in", storeStatus }), "account");
});

test("dashboard stays neutral while auth or store is loading", () => {
  assert.equal(dashboardRouteMode({ authStatus: "checking", storeStatus: "ready", isAdmin: false }), "checking");
  assert.equal(dashboardRouteMode({ authStatus: "signed_in", storeStatus: "loading", isAdmin: false }), "checking");
});

test("dashboard remains visible for known admins during background store refresh", () => {
  const storeStatus = privateStoreRouteStatus({ revalidating: true, hasLoadedStore: true });
  assert.equal(dashboardRouteMode({ authStatus: "signed_in", storeStatus, isAdmin: true }), "dashboard");
});

test("dashboard only opens for admins after checks finish", () => {
  assert.equal(dashboardRouteMode({ authStatus: "signed_in", storeStatus: "ready", isAdmin: true }), "dashboard");
  assert.equal(dashboardRouteMode({ authStatus: "signed_in", storeStatus: "ready", isAdmin: false }), "not_found");
  assert.equal(dashboardRouteMode({ authStatus: "signed_out", storeStatus: "ready", isAdmin: false }), "not_found");
});
