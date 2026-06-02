import assert from "node:assert/strict";
import test from "node:test";

import {
  checkoutUrlForProduct,
  normalizeProductCheckout,
  normalizeProductsForStore,
} from "../src/lib/product-model.js";

test("checkout URL resolves from the selected variation", () => {
  const product = normalizeProductCheckout({
    id: "velocity",
    name: "Velocity",
    keys: [
      { id: "weekly", label: "Weekly", checkoutUrl: " https://checkout.example/weekly " },
      { id: "monthly", label: "Monthly", checkoutUrl: "https://checkout.example/monthly" },
    ],
  });

  assert.equal(checkoutUrlForProduct(product, "weekly"), "https://checkout.example/weekly");
  assert.equal(checkoutUrlForProduct(product, "monthly"), "https://checkout.example/monthly");
});

test("legacy global redirect URL is not copied into products", () => {
  const [product] = normalizeProductsForStore(
    [{ id: "cipher", name: "Cipher" }],
    { store: { redirectUrl: "https://legacy.example/shop" } },
  );

  assert.equal(product.checkoutUrl, "");
  assert.equal(checkoutUrlForProduct(product), "");
});

test("metadata checkout URL normalizes into the public product shape", () => {
  const product = normalizeProductCheckout({
    id: "halo",
    name: "Halo",
    keys: [{ id: "lifetime", label: "Lifetime", metadata: { checkoutUrl: "https://checkout.example/halo" } }],
  });

  assert.equal(product.keys[0].checkoutUrl, "https://checkout.example/halo");
});
