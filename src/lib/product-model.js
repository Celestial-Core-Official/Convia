function cleanCheckoutUrl(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function checkoutUrlForProduct(product = {}) {
  return cleanCheckoutUrl(product.checkoutUrl ?? product.metadata?.checkoutUrl ?? "");
}

export function normalizeProductCheckout(product = {}) {
  return {
    ...product,
    checkoutUrl: cleanCheckoutUrl(product.checkoutUrl ?? product.metadata?.checkoutUrl ?? product.metadata?.redirectUrl ?? ""),
  };
}

export function normalizeProductsForStore(products = []) {
  if (!Array.isArray(products)) return [];
  return products.map(normalizeProductCheckout);
}
