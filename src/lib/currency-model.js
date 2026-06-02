export const BASE_CURRENCY = "USD";

export const CURRENCY_OPTIONS = [
  { code: "USD", label: "USD", symbol: "$" },
  { code: "EUR", label: "EUR", symbol: "€" },
  { code: "GBP", label: "GBP", symbol: "£" },
  { code: "PLN", label: "PLN", symbol: "zł" },
  { code: "CAD", label: "CAD", symbol: "C$" },
  { code: "AUD", label: "AUD", symbol: "A$" },
];

const CURRENCY_CODES = new Set(CURRENCY_OPTIONS.map((currency) => currency.code));

export function normalizeCurrencyCode(value) {
  const raw = String(value || BASE_CURRENCY).trim().toUpperCase();
  const legacyLabelMatch = raw.match(/^([A-Z]{3})\b/);
  const code = legacyLabelMatch?.[1] || raw;
  return CURRENCY_CODES.has(code) ? code : BASE_CURRENCY;
}

export function currencySymbol(code) {
  const normalized = normalizeCurrencyCode(code);
  return CURRENCY_OPTIONS.find((currency) => currency.code === normalized)?.symbol || "$";
}

export function rateForCurrency(rates = {}, code = BASE_CURRENCY) {
  const normalized = normalizeCurrencyCode(code);
  if (normalized === BASE_CURRENCY) return 1;
  const rate = Number(rates?.[normalized]);
  return Number.isFinite(rate) && rate > 0 ? rate : 1;
}

export function convertUsdPrice(value, rate = 1) {
  const amount = Number(value || 0) * Number(rate || 1);
  return Math.round(amount * 100) / 100;
}

export function formatConvertedPrice(value, code = BASE_CURRENCY) {
  const normalized = normalizeCurrencyCode(code);
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: normalized,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(value || 0));
  } catch {
    return `${currencySymbol(normalized)}${Number(value || 0).toFixed(2)}`;
  }
}
