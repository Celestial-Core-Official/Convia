import assert from "node:assert/strict";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import test from "node:test";

import { transform } from "esbuild";

process.env.VITE_SUPABASE_URL ||= "https://example.supabase.co";
process.env.SUPABASE_SERVICE_ROLE_KEY ||= "test-service-role-key";

async function importStoreModule() {
  const source = await readFile(new URL("../api/_lib/store.ts", import.meta.url), "utf8");
  const compiled = await transform(source, {
    loader: "ts",
    format: "esm",
    platform: "node",
    target: "node20",
  });
  const dir = new URL("./.tmp/", import.meta.url);
  await mkdir(dir, { recursive: true });
  const file = new URL(`store-${Date.now()}-${Math.random().toString(36).slice(2)}.mjs`, dir);
  await writeFile(file, compiled.code);
  const mod = await import(`${file.href}?t=${Date.now()}`);
  await rm(dir, { recursive: true, force: true });
  return mod;
}

test("backend product normalization exposes variation checkout URLs and status links", async () => {
  const { normalizeProduct } = await importStoreModule();

  const product = normalizeProduct({
    id: "velocity",
    name: "Velocity",
    tier: "EXECUTOR",
    category_id: "Executors",
    status: "ok",
    status_label: "Undetected",
    metadata: { statusLink: " https://status.example/velocity " },
    product_variations: [
      {
        id: "weekly",
        label: "Weekly",
        price: "9.99",
        metadata: { checkoutUrl: " https://checkout.example/weekly " },
      },
    ],
  });

  assert.equal(product.statusLink, "https://status.example/velocity");
  assert.equal(product.keys[0].checkoutUrl, "https://checkout.example/weekly");
});

test("backend role gates reserve roster changes for owners", async () => {
  const { canPerformAdminAction } = await importStoreModule();

  assert.equal(canPerformAdminAction("Support", "set-ticket-status"), true);
  assert.equal(canPerformAdminAction("Support", "reply-ticket-admin"), true);
  assert.equal(canPerformAdminAction("Support", "save-products"), false);
  assert.equal(canPerformAdminAction("Support", "save-appearance"), false);
  assert.equal(canPerformAdminAction("Admin", "upload-product-image"), true);
  assert.equal(canPerformAdminAction("Admin", "save-appearance"), true);
  assert.equal(canPerformAdminAction("Admin", "save-settings"), false);
  assert.equal(canPerformAdminAction("Admin", "save-admins"), false);
  assert.equal(canPerformAdminAction("Owner", "save-settings"), true);
  assert.equal(canPerformAdminAction("Owner", "save-admins"), true);
});

test("support store is scoped to tickets and the caller role only", async () => {
  const { adminDb, loadStore } = await importStoreModule();
  installLoadStoreMock(adminDb, "Support");

  const store = await loadStore("support-token");

  assert.equal(store.IS_ADMIN, true);
  assert.equal(store.PRODUCTS.some((product) => product.visible === false), false);
  assert.deepEqual(store.EVENTS, []);
  assert.deepEqual(store.ADMINS.map((admin) => ({ id: admin.id, role: admin.role, you: admin.you })), [
    { id: "support-user", role: "Support", you: true },
  ]);
  assert.deepEqual(store.TICKETS.map((ticket) => ticket.id), [77]);
});

test("admin store keeps non-settings dashboard data without the admin roster", async () => {
  const { adminDb, loadStore } = await importStoreModule();
  installLoadStoreMock(adminDb, "Admin");

  const store = await loadStore("admin-token");

  assert.equal(store.IS_ADMIN, true);
  assert.equal(store.PRODUCTS.some((product) => product.visible === false), true);
  assert.equal(store.EVENTS.length, 1);
  assert.deepEqual(store.ADMINS.map((admin) => ({ id: admin.id, role: admin.role, you: admin.you })), [
    { id: "admin-user", role: "Admin", you: true },
  ]);
  assert.deepEqual(store.TICKETS.map((ticket) => ticket.id), [77]);
});

function installLoadStoreMock(adminDb, role) {
  const userId = `${role.toLowerCase()}-user`;
  const user = {
    id: userId,
    email: `${role.toLowerCase()}@example.test`,
    app_metadata: {},
    user_metadata: { name: `${role} User` },
    created_at: "2026-01-01T00:00:00.000Z",
  };

  const adminRows = [
    { id: 1, user_id: userId, discord_id: null, display_name: `${role} User`, role, is_active: true },
    { id: 2, user_id: "owner-user", discord_id: null, display_name: "Owner User", role: "Owner", is_active: true },
    { id: 3, user_id: "admin-user", discord_id: null, display_name: "Admin User", role: "Admin", is_active: true },
  ];

  adminDb.auth.getUser = async () => ({ data: { user }, error: null });
  adminDb.from = (table) => makeSupabaseQuery(table, role, user, adminRows);
}

function makeSupabaseQuery(table, role, user, adminRows) {
  const query = {
    table,
    filters: [],
    selected: "",
    select(columns) {
      this.selected = columns || "";
      return this;
    },
    eq(column, value) {
      this.filters.push({ column, value });
      return this;
    },
    or() {
      return this;
    },
    order() {
      Object.assign(this, responseForQuery(this, role, user, adminRows));
      return this;
    },
    limit() {
      Object.assign(this, responseForQuery(this, role, user, adminRows));
      return this;
    },
    maybeSingle() {
      return Promise.resolve(singleResponseForQuery(this, role, user, adminRows));
    },
    then(resolve, reject) {
      return Promise.resolve(responseForQuery(this, role, user, adminRows)).then(resolve, reject);
    },
  };
  return query;
}

function singleResponseForQuery(query, role, user, adminRows) {
  if (query.table === "admin_members") return { data: { id: 1, role }, error: null };
  if (query.table === "site_settings") {
    return {
      data: {
        general: { storeName: "Convia", supportEmail: "support@example.test" },
        store: { maintenance: false },
        discord: { invite: "https://discord.example.test" },
        payments: {},
        appearance: { colors: { accent: "#0ea5e9" } },
      },
      error: null,
    };
  }
  if (query.table === "profiles") {
    return {
      data: {
        id: user.id,
        display_name: `${role} User`,
        discord_handle: `${role.toLowerCase()}#0001`,
        email: user.email,
        hue: 180,
        avatar_url: null,
        created_at: "2026-01-01T00:00:00.000Z",
      },
      error: null,
    };
  }
  return { data: null, error: null };
}

function responseForQuery(query, role, user, adminRows) {
  if (query.table === "categories") {
    return { data: [{ id: "Executors", label: "Executors" }], error: null };
  }
  if (query.table === "products") {
    const rows = [
      productRow("visible-product", true),
      productRow("hidden-product", false),
    ];
    const onlyActive = query.filters.some((filter) => filter.column === "is_active" && filter.value === true);
    return { data: onlyActive ? rows.filter((row) => row.is_active) : rows, error: null };
  }
  if (query.table === "status_incidents") return { data: [], error: null };
  if (query.table === "dashboard_events") {
    return { data: [{ actor_name: "Owner User", body: "changed settings", created_at: "2026-01-02T00:00:00.000Z" }], error: null };
  }
  if (query.table === "licenses" || query.table === "orders") return { data: [], error: null };
  if (query.table === "tickets") {
    const scopedToUser = query.filters.some((filter) => filter.column === "user_id");
    if (scopedToUser) return { data: [], error: null };
    return {
      data: [{
        id: 77,
        subject: "Need help",
        user_id: "customer-user",
        status: "open",
        priority: "med",
        updated_at: "2026-01-03T00:00:00.000Z",
        products: { name: "Visible Product" },
        profiles: { display_name: "Customer User", discord_handle: "customer#0001", email: "customer@example.test", hue: 220 },
        ticket_messages: [],
      }],
      error: null,
    };
  }
  if (query.table === "admin_members") return { data: adminRows, error: null };
  return { data: [], error: null };
}

function productRow(id, isActive) {
  return {
    id,
    name: id === "hidden-product" ? "Hidden Product" : "Visible Product",
    tier: "EXECUTOR",
    categories: { id: "Executors", label: "Executors" },
    platforms: ["Windows"],
    arch: "x64",
    status: "ok",
    status_label: "Undetected",
    rating: 5,
    sales: 10,
    tagline: "",
    about: "",
    features: [],
    image_url: null,
    metadata: {},
    is_featured: false,
    is_active: isActive,
    product_variations: [],
  };
}

test("product saves keep dashboard statuses and do not send temp variation ids", async () => {
  const { adminDb, saveProducts } = await importStoreModule();
  const calls = [];
  const savedVariationId = "11111111-1111-4111-8111-111111111111";

  adminDb.from = (table) => ({
    upsert(payload) {
      calls.push({ table, payload });
      if (table !== "product_variations") return Promise.resolve({ error: null });

      const hasInvalidId = Object.prototype.hasOwnProperty.call(payload, "id") && !/^[0-9a-f-]{36}$/i.test(payload.id);
      return {
        select: () => ({
          single: async () => hasInvalidId
            ? { data: null, error: new Error("invalid uuid sent to product_variations") }
            : { data: { id: payload.id || savedVariationId }, error: null },
        }),
      };
    },
    select() {
      return {
        eq: async () => ({ data: [{ id: savedVariationId }], error: null }),
      };
    },
    update(payload) {
      calls.push({ table, payload });
      return {
        in: async () => ({ error: null }),
      };
    },
  });

  await saveProducts([{
    id: "velocity",
    name: "Velocity",
    tier: "EXECUTOR",
    category: "Executors",
    platform: ["Windows"],
    status: "linked",
    statusLabel: "Linked",
    keys: [{ id: "var-123", label: "Monthly", price: 9.99 }],
  }]);

  const productPayload = calls.find((call) => call.table === "products").payload;
  const variationPayload = calls.find((call) => call.table === "product_variations").payload;

  assert.equal(productPayload.status, "linked");
  assert.equal(Object.prototype.hasOwnProperty.call(variationPayload, "id"), false);
});

test("supabase product status constraint matches dashboard status presets", async () => {
  const schema = await readFile(new URL("../supabase/schema.sql", import.meta.url), "utf8");

  assert.match(schema, /products_status_check/);
  for (const status of ["ok", "warn", "down", "custom", "linked", "none"]) {
    assert.match(schema, new RegExp(`'${status}'`));
  }
});
