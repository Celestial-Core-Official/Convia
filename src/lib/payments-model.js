export const DEFAULT_PAYMENT_BADGES = Object.freeze({
  Card: true,
  PayPal: true,
  Crypto: true,
  "Apple Pay": true,
  "Google Pay": false,
  CashApp: true,
  Robux: true,
});

export const PAYMENT_BADGE_ORDER = Object.freeze(Object.keys(DEFAULT_PAYMENT_BADGES));

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function knownPaymentName(value) {
  if (typeof value !== "string") return "";
  const name = value.trim();
  if (!name || /^\d+$/.test(name)) return "";
  return Object.hasOwn(DEFAULT_PAYMENT_BADGES, name) ? name : "";
}

function enabledValue(value) {
  if (isObject(value) && Object.hasOwn(value, "enabled")) return value.enabled !== false;
  return value !== false;
}

export function normalizePaymentSettings(value = {}) {
  const normalized = { ...DEFAULT_PAYMENT_BADGES };

  const apply = (name, enabled) => {
    const paymentName = knownPaymentName(name);
    if (!paymentName) return;
    normalized[paymentName] = enabledValue(enabled);
  };

  if (Array.isArray(value)) {
    for (const entry of value) {
      if (typeof entry === "string") apply(entry, true);
      else if (isObject(entry)) apply(entry.name, entry.enabled);
    }
    return normalized;
  }

  if (isObject(value)) {
    for (const [name, enabled] of Object.entries(value)) apply(name, enabled);
  }

  return normalized;
}

export function paymentBadgesFromSettings(value = {}) {
  const settings = normalizePaymentSettings(value);
  return PAYMENT_BADGE_ORDER.filter((name) => settings[name]);
}

export function serializePaymentSettings(value = {}) {
  const settings = normalizePaymentSettings(value);
  return PAYMENT_BADGE_ORDER.map((name) => ({ name, enabled: Boolean(settings[name]) }));
}
