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
  assert.equal(canPerformAdminAction("Support", "save-products"), false);
  assert.equal(canPerformAdminAction("Admin", "upload-product-image"), true);
  assert.equal(canPerformAdminAction("Admin", "save-admins"), false);
  assert.equal(canPerformAdminAction("Owner", "save-admins"), true);
});
