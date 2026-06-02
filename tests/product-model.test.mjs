import assert from "node:assert/strict";
import test from "node:test";

import {
  checkoutUrlForProduct,
  normalizeProductCheckout,
  normalizeProductsForStore,
} from "../src/lib/product-model.js";

test("checkout URL is read from the product only", () => {
  const product = normalizeProductCheckout({
    id: "velocity",
    name: "Velocity",
    checkoutUrl: " https://checkout.example/velocity ",
  });

  assert.equal(product.checkoutUrl, "https://checkout.example/velocity");
  assert.equal(checkoutUrlForProduct(product), "https://checkout.example/velocity");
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
    metadata: { checkoutUrl: "https://checkout.example/halo" },
  });

  assert.equal(product.checkoutUrl, "https://checkout.example/halo");
});
