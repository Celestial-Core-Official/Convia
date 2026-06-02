import assert from "node:assert/strict";
import test from "node:test";

import {
  DEFAULT_PAYMENT_BADGES,
  PAYMENT_BADGE_ORDER,
  normalizePaymentSettings,
  paymentBadgesFromSettings,
  serializePaymentSettings,
} from "../src/lib/payments-model.js";

const seededPaymentRows = [
  { name: "Card", enabled: true },
  { name: "PayPal", enabled: true },
  { name: "Crypto", enabled: true },
  { name: "Apple Pay", enabled: true },
  { name: "Google Pay", enabled: false },
  { name: "CashApp", enabled: true },
  { name: "Robux", enabled: true },
];

test("seeded payment rows normalize to dashboard toggle settings", () => {
  assert.deepEqual(normalizePaymentSettings(seededPaymentRows), DEFAULT_PAYMENT_BADGES);
});

test("corrupted numeric payment names are filtered before badges render", () => {
  const corruptedRows = [
    { name: "0", enabled: { name: "Card", enabled: true } },
    { name: "1", enabled: { name: "PayPal", enabled: true } },
    { name: "Card", enabled: true },
    { name: "Google Pay", enabled: false },
    { name: "Robux", enabled: true },
  ];

  assert.deepEqual(paymentBadgesFromSettings(corruptedRows), [
    "Card",
    "PayPal",
    "Crypto",
    "Apple Pay",
    "CashApp",
    "Robux",
  ]);
});

test("serializing payment settings never persists array index keys", () => {
  const badMerge = { ...DEFAULT_PAYMENT_BADGES, ...seededPaymentRows };

  assert.deepEqual(
    serializePaymentSettings(badMerge).map((payment) => payment.name),
    PAYMENT_BADGE_ORDER,
  );
});
