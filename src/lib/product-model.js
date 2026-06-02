function cleanCheckoutUrl(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function checkoutUrlForProduct(product = {}, variationId) {
  const keys = Array.isArray(product.keys) ? product.keys : [];
  const selected = keys.find((key) => String(key.id) === String(variationId)) || keys[0];
  return cleanCheckoutUrl(selected?.checkoutUrl ?? selected?.metadata?.checkoutUrl ?? "");
}

export function normalizeProductCheckout(product = {}) {
  const keys = Array.isArray(product.keys)
    ? product.keys.map((key) => ({
      ...key,
      checkoutUrl: cleanCheckoutUrl(key.checkoutUrl ?? key.metadata?.checkoutUrl ?? ""),
    }))
    : product.keys;
  return {
    ...product,
    checkoutUrl: "",
    keys,
  };
}

export function normalizeProductsForStore(products = []) {
  if (!Array.isArray(products)) return [];
  return products.map(normalizeProductCheckout);
}
