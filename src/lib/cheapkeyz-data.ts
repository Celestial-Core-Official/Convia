import { supabase } from "./supabase";
import {
  normalizePaymentSettings,
  paymentBadgesFromSettings,
  serializePaymentSettings,
} from "./payments-model.js";
import { normalizeProductsForStore } from "./product-model.js";

export type CheapKeyzStore = {
  IS_ADMIN?: boolean;
  PRODUCTS: any[];
  CATEGORIES: any[];
  PAYMENTS: string[];
  FAQ: Array<{ q: string; a: string }>;
  SETTINGS: any;
  APPEARANCE: any;
  ACCOUNT: any;
  TICKETS: any[];
  INCIDENTS: any[];
  EVENTS: any[];
  ADMINS?: any[];
};

export const emptyStore = (): CheapKeyzStore => ({
  IS_ADMIN: false,
  PRODUCTS: [],
  CATEGORIES: [{ id: "All", label: "All Products" }],
  PAYMENTS: [],
  FAQ: [],
  SETTINGS: {
    general: { storeName: "CheapKeyz", tagline: "", supportEmail: "" },
    store: { maintenance: false, showStock: false, showStatus: true },
    payments: normalizePaymentSettings(),
    discord: { invite: "" },
  },
  APPEARANCE: {},
  ACCOUNT: {
    user: { name: "Guest", handle: "Not signed in", tier: "MEMBER", since: "", days: 0, hue: 285 },
    stats: { activeKeys: 0, purchases: 0, tickets: 0 },
    keys: [],
    purchases: [],
    tickets: [],
  },
  TICKETS: [],
  INCIDENTS: [],
  EVENTS: [],
  ADMINS: [],
});

async function authHeader() {
  const { data } = await supabase?.auth.getSession() ?? { data: { session: null } };
  return data.session?.access_token ? { Authorization: `Bearer ${data.session.access_token}` } : {};
}

async function apiJson(path: string, init: RequestInit = {}) {
  const headers = {
    "content-type": "application/json",
    ...(await authHeader()),
    ...(init.headers || {}),
  };
  // Hard timeout so a hung request can never leave the UI stuck "loading".
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(path, { ...init, headers, signal: controller.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed: ${res.status}`);
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

/* -----------------------------------------------------------------
   Instant-load cache (stale-while-revalidate).
   Only the PUBLIC storefront slice is cached to localStorage — never
   ACCOUNT / TICKETS / ADMINS / IS_ADMIN. The app paints the cached
   storefront + theme immediately, then revalidates from the API.
----------------------------------------------------------------- */
const CK_CACHE_KEY = "ck:store:v1";
const PUBLIC_SLICE = ["PRODUCTS", "CATEGORIES", "PAYMENTS", "FAQ", "SETTINGS", "APPEARANCE", "INCIDENTS"] as const;

function writeCache(store: CheapKeyzStore) {
  try {
    const slice: Record<string, unknown> = {};
    for (const k of PUBLIC_SLICE) slice[k] = (store as any)[k];
    localStorage.setItem(CK_CACHE_KEY, JSON.stringify(slice));
  } catch {
    /* private mode / quota — caching is best-effort */
  }
}

function hydrateFromCache() {
  try {
    const raw = localStorage.getItem(CK_CACHE_KEY);
    if (!raw) return;
    window.CK = normalizeStore(JSON.parse(raw));
  } catch {
    /* corrupt cache — ignore and load fresh */
  }
}

function normalizeStore(store: Partial<CheapKeyzStore> = {}) {
  const defaults = emptyStore();
  const merged = { ...defaults, ...store };
  const rawSettings = { ...defaults.SETTINGS, ...(merged.SETTINGS || {}) };
  const { redirectUrl: _legacyRedirectUrl, ...storeSettings } = rawSettings.store || {};
  const settings = {
    ...rawSettings,
    store: { ...defaults.SETTINGS.store, ...storeSettings },
  };
  const paymentSettings = normalizePaymentSettings(settings.payments ?? merged.PAYMENTS);

  merged.SETTINGS = { ...settings, payments: paymentSettings };
  merged.PAYMENTS = paymentBadgesFromSettings(paymentSettings);
  merged.PRODUCTS = normalizeProductsForStore(merged.PRODUCTS);
  return merged;
}

function applyStore(store: CheapKeyzStore) {
  window.CK = normalizeStore(store);
  writeCache(window.CK);
  return window.CK;
}

export async function loadCheapKeyzStore(): Promise<CheapKeyzStore> {
  try {
    const data = await apiJson("/api/dashboard");
    // Only adopt a well-formed store. A malformed/non-JSON 200 (e.g. an SPA
    // fallback in dev, or a transient bad response) must not blank the catalog.
    if (!data || !Array.isArray(data.PRODUCTS)) return window.CK;
    return applyStore(data);
  } catch (error) {
    // Revalidation failed (offline / API hiccup): keep whatever is already in
    // window.CK (cached storefront) rather than blanking it to empty.
    console.error(error);
    return window.CK;
  }
}

export async function bootstrapFirstOwner(): Promise<void> {
  try {
    await apiJson("/api/dashboard", {
      method: "POST",
      body: JSON.stringify({ action: "first-owner" }),
    });
  } catch {
    // Silently ignore — not an admin yet is expected for normal users
  }
}

export async function saveSiteSettings(settings: any, appearance?: any) {
  try {
    const { redirectUrl: _legacyRedirectUrl, ...storeSettings } = settings?.store || {};
    const { clientId: _clientId, gateDashboard: _gateDashboard, ...discordSettings } = settings?.discord || {};
    const { currency: _legacyCurrency, ...generalSettings } = settings?.general || {};
    const normalizedSettings = {
      ...settings,
      general: generalSettings,
      store: storeSettings,
      discord: discordSettings,
      payments: serializePaymentSettings(settings?.payments),
    };
    const data = await apiJson("/api/dashboard", {
      method: "POST",
      body: JSON.stringify({
        action: "save-settings",
        settings: normalizedSettings,
        appearance: appearance || window.CK?.APPEARANCE || {},
      }),
    });
    if (data.store) {
      applyStore(data.store);
      const savedAppearance = data.store.APPEARANCE;
      if (savedAppearance) {
        window.dispatchEvent(new CustomEvent("cheapkeyz:appearance", { detail: savedAppearance }));
      }
    }
    return { error: null };
  } catch (error) {
    return { error };
  }
}

export async function saveAppearance(appearance: any) {
  const settings = window.CK?.SETTINGS || emptyStore().SETTINGS;
  try {
    const data = await apiJson("/api/dashboard", {
      method: "POST",
      body: JSON.stringify({
        action: "save-appearance",
        settings,
        appearance,
      }),
    });
    if (data.store) {
      applyStore(data.store);
      window.dispatchEvent(new CustomEvent("cheapkeyz:appearance", { detail: data.store.APPEARANCE }));
    }
    return { error: null };
  } catch (error) {
    return { error };
  }
}

export async function saveProducts(products: any[]) {
  try {
    const data = await apiJson("/api/dashboard", {
      method: "POST",
      body: JSON.stringify({ action: "save-products", products }),
    });
    if (data.store) applyStore(data.store);
    return { error: null };
  } catch (error) {
    return { error };
  }
}

export async function uploadProductImage(file: File): Promise<{ url: string | null; error: any }> {
  if (file.size > 3 * 1024 * 1024) return { url: null, error: new Error("Image must be 3MB or smaller.") };
  try {
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error || new Error("Could not read image."));
      reader.onload = () => resolve(String(reader.result || ""));
      reader.readAsDataURL(file);
    });
    const data = await apiJson("/api/dashboard", {
      method: "POST",
      body: JSON.stringify({
        action: "upload-product-image",
        fileName: file.name,
        contentType: file.type || "image/png",
        base64,
      }),
    });
    return { url: data.url || null, error: null };
  } catch (error) {
    return { url: null, error };
  }
}

export async function saveAdmins(admins: any[]) {
  try {
    const data = await apiJson("/api/dashboard", {
      method: "POST",
      body: JSON.stringify({ action: "save-admins", admins }),
    });
    if (data.store) applyStore(data.store);
    return { error: null };
  } catch (error) {
    return { error };
  }
}

export async function createTicket(ticket: { subject: string; message: string; productId?: string; priority?: string }) {
  try {
    const data = await apiJson("/api/dashboard", {
      method: "POST",
      body: JSON.stringify({ action: "create-ticket", ...ticket }),
    });
    if (data.store) applyStore(data.store);
    return { error: null, ticketId: data.ticketId };
  } catch (error) {
    return { error };
  }
}

export async function replyToTicket(ticketId: number | string, message: string, as?: "user" | "admin") {
  try {
    const body: any = { action: as === "admin" ? "reply-ticket-admin" : "reply-ticket", ticketId, message };
    if (as) body.as = as;
    const data = await apiJson("/api/dashboard", {
      method: "POST",
      body: JSON.stringify(body),
    });
    if (data.store) applyStore(data.store);
    return { error: null };
  } catch (error) {
    return { error };
  }
}

export async function setTicketStatus(ticketId: number | string, status: "open" | "pending" | "closed") {
  try {
    const data = await apiJson("/api/dashboard", {
      method: "POST",
      body: JSON.stringify({ action: "set-ticket-status", ticketId, status }),
    });
    if (data.store) applyStore(data.store);
    return { error: null };
  } catch (error) {
    return { error };
  }
}

declare global {
  interface Window {
    CK: CheapKeyzStore;
    CKData: {
      loadCheapKeyzStore: typeof loadCheapKeyzStore;
      bootstrapFirstOwner: typeof bootstrapFirstOwner;
      saveSiteSettings: typeof saveSiteSettings;
      saveAppearance: typeof saveAppearance;
      saveProducts: typeof saveProducts;
      saveAdmins: typeof saveAdmins;
      uploadProductImage: typeof uploadProductImage;
      createTicket: typeof createTicket;
      replyToTicket: typeof replyToTicket;
      setTicketStatus: typeof setTicketStatus;
    };
  }
}

window.CK = window.CK || emptyStore();
hydrateFromCache(); // paint last-known storefront + theme on first render
window.CKData = {
  loadCheapKeyzStore,
  bootstrapFirstOwner,
  saveSiteSettings,
  saveAppearance,
  saveProducts,
  saveAdmins,
  uploadProductImage,
  createTicket,
  replyToTicket,
  setTicketStatus,
};
