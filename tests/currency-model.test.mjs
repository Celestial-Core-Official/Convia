import assert from "node:assert/strict";
import test from "node:test";

import {
  convertUsdPrice,
  currencySymbol,
  formatConvertedPrice,
  normalizeCurrencyCode,
  rateForCurrency,
} from "../src/lib/currency-model.js";

test("currency codes normalize from legacy labels and user choices", () => {
  assert.equal(normalizeCurrencyCode("EUR (€)"), "EUR");
  assert.equal(normalizeCurrencyCode("pln"), "PLN");
  assert.equal(normalizeCurrencyCode("Robux (R$)"), "USD");
});

test("USD prices convert through the selected currency rate", () => {
  const rates = { EUR: 0.92, PLN: 4.04 };

  assert.equal(rateForCurrency(rates, "USD"), 1);
  assert.equal(convertUsdPrice(5, rateForCurrency(rates, "EUR")), 4.6);
  assert.equal(convertUsdPrice(5, rateForCurrency(rates, "PLN")), 20.2);
});

test("converted prices format with the selected currency symbol", () => {
  assert.equal(currencySymbol("USD"), "$");
  assert.equal(currencySymbol("PLN"), "zł");
  assert.equal(formatConvertedPrice(4.6, "EUR"), "€4.60");
});
