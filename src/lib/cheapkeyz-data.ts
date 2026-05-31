import { supabase } from "./supabase";

export type CheapKeyzStore = {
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
};

export const emptyStore = (): CheapKeyzStore => ({
  PRODUCTS: [],
  CATEGORIES: [{ id: "All", label: "All Products" }],
  PAYMENTS: [],
  FAQ: [],
  SETTINGS: {
    general: { storeName: "CheapKeyz", tagline: "", supportEmail: "", currency: "USD ($)" },
    store: { redirectUrl: "", maintenance: false, showStock: false, showStatus: true },
    payments: {},
    discord: { invite: "", clientId: "", gateDashboard: true },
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
});

const formatDate = (value?: string | null) => {
  if (!value) return "";
  return new Intl.DateTimeFormat("en", { month: "short", day: "2-digit", year: "numeric" }).format(new Date(value));
};

const relative = (value?: string | null) => {
  if (!value) return "";
  const ms = Date.now() - new Date(value).getTime();
  const min = Math.max(0, Math.round(ms / 60000));
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
};

const normalizeProduct = (row: any) => {
  const keys = (row.product_variations || [])
    .filter((v: any) => v.is_active !== false)
    .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((v: any) => ({
      id: v.id,
      label: v.label,
      price: Number(v.price || 0),
      compareAt: v.compare_at == null ? null : Number(v.compare_at),
      stock: v.stock,
      best: v.is_best,
    }));
  return {
    id: row.id,
    name: row.name,
    tier: row.tier,
    category: row.categories?.id || row.category_id || "Uncategorized",
    platform: row.platforms || [],
    arch: row.arch,
    status: row.status,
    statusLabel: row.status_label,
    rating: Number(row.rating || 0),
    sales: row.sales || 0,
    tagline: row.tagline || "",
    about: row.about || "",
    features: row.features || [],
    imageUrl: row.image_url,
    featured: row.is_featured,
    keys,
    from: keys.length ? Math.min(...keys.map((k: any) => k.price)) : 0,
  };
};

export async function loadCheapKeyzStore(): Promise<CheapKeyzStore> {
  const store = emptyStore();
  if (!supabase) {
    window.CK = store;
    return store;
  }

  const { data: authData } = await supabase.auth.getUser();
  const userId = authData.user?.id;

  const [settingsRes, categoriesRes, productsRes, incidentsRes, eventsRes] = await Promise.all([
    supabase.from("site_settings").select("*").eq("id", true).maybeSingle(),
    supabase.from("categories").select("*").eq("is_active", true).order("sort_order"),
    supabase.from("products").select("*, categories(id,label), product_variations(*)").eq("is_active", true).order("sort_order"),
    supabase.from("status_incidents").select("*, products(name)").order("occurred_at", { ascending: false }).limit(20),
    supabase.from("dashboard_events").select("*").order("created_at", { ascending: false }).limit(20),
  ]);

  if (settingsRes.data) {
    const data = settingsRes.data;
    store.SETTINGS = {
      ...store.SETTINGS,
      general: { ...store.SETTINGS.general, ...(data.general || {}) },
      store: { ...store.SETTINGS.store, ...(data.store || {}) },
      discord: { ...store.SETTINGS.discord, ...(data.discord || {}) },
      payments: data.payments || [],
    };
    store.APPEARANCE = data.appearance || {};
    store.PAYMENTS = Array.isArray(data.payments)
      ? data.payments.filter((p: any) => p.enabled !== false).map((p: any) => p.name || p)
      : Object.keys(data.payments || {}).filter((k) => data.payments[k]);
    store.FAQ = data.general?.faq || [];
  }

  store.CATEGORIES = [
    { id: "All", label: "All Products" },
    ...(categoriesRes.data || []).map((c: any) => ({ id: c.id, label: c.label })),
  ];
  store.PRODUCTS = (productsRes.data || []).map(normalizeProduct);
  store.INCIDENTS = (incidentsRes.data || []).map((i: any) => ({
    state: i.state,
    color: i.color || "var(--warn)",
    svc: i.products?.name || "System",
    title: i.title,
    time: formatDate(i.occurred_at),
    body: i.body,
  }));
  store.EVENTS = eventsRes.data || [];

  if (userId) {
    const [profileRes, licensesRes, ordersRes, ticketsRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("licenses").select("*, products(*), product_variations(*)").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("orders").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("tickets").select("*, products(name), ticket_messages(*)").order("updated_at", { ascending: false }),
    ]);
    const profile = profileRes.data;
    const licenses = licensesRes.data || [];
    const orders = ordersRes.data || [];
    const tickets = ticketsRes.data || [];
    store.ACCOUNT = {
      user: {
        name: profile?.display_name || authData.user?.email || "Account",
        handle: profile?.discord_handle || profile?.email || authData.user?.email || "",
        tier: profile?.tier || "MEMBER",
        since: formatDate(profile?.created_at),
        days: profile?.created_at ? Math.max(0, Math.round((Date.now() - new Date(profile.created_at).getTime()) / 86400000)) : 0,
        hue: profile?.hue || 285,
      },
      stats: {
        activeKeys: licenses.filter((l: any) => l.status === "active").length,
        purchases: orders.length,
        tickets: tickets.filter((t: any) => t.status === "open").length,
      },
      keys: licenses.map((l: any) => ({
        product: l.products?.name || "Product",
        tier: l.products?.tier || "",
        plan: l.product_variations?.label || "",
        status: l.status === "expired" ? "down" : l.status === "expiring" ? "warn" : "ok",
        statusLabel: l.status,
        key: l.license_key,
        platform: l.products?.platforms || [],
        daysLeft: l.expires_at ? Math.max(0, Math.ceil((new Date(l.expires_at).getTime() - Date.now()) / 86400000)) : 0,
        daysTotal: l.starts_at && l.expires_at ? Math.max(1, Math.ceil((new Date(l.expires_at).getTime() - new Date(l.starts_at).getTime()) / 86400000)) : 1,
        hwid: l.hwid || "Not bound",
      })),
      purchases: orders.map((o: any) => ({
        id: o.id,
        date: formatDate(o.created_at),
        item: o.metadata?.product_name || "Order",
        plan: o.metadata?.variation_label || "",
        amount: Number(o.amount || 0),
        method: o.payment_method || "",
        status: o.status,
      })),
      tickets: tickets.map((t: any) => {
        const messages = (t.ticket_messages || []).sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        return {
          id: t.id,
          subject: t.subject,
          status: t.status,
          updated: relative(t.updated_at),
          preview: messages[messages.length - 1]?.body || "",
        };
      }),
    };
    store.TICKETS = tickets.map((t: any) => ({
      id: t.id,
      subject: t.subject,
      user: profile?.display_name || "customer",
      handle: profile?.discord_handle || profile?.email || "",
      status: t.status,
      priority: t.priority,
      hue: profile?.hue || 285,
      updated: relative(t.updated_at),
      product: t.products?.name || "-",
      thread: (t.ticket_messages || [])
        .sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
        .map((m: any) => ({ from: m.author_type, t: relative(m.created_at), body: m.body })),
    }));
  }

  window.CK = store;
  return store;
}

export async function saveSiteSettings(settings: any, appearance?: any) {
  if (!supabase) return { error: new Error("Supabase is not configured") };
  return supabase.from("site_settings").upsert({
    id: true,
    general: settings.general || {},
    store: settings.store || {},
    discord: settings.discord || {},
    payments: Array.isArray(settings.payments)
      ? settings.payments
      : Object.entries(settings.payments || {}).map(([name, enabled]) => ({ name, enabled })),
    appearance: appearance || window.CK?.APPEARANCE || {},
  });
}

export async function saveAppearance(appearance: any) {
  const current = window.CK?.SETTINGS || emptyStore().SETTINGS;
  return saveSiteSettings(current, appearance);
}

export async function saveProducts(products: any[]) {
  if (!supabase) return { error: new Error("Supabase is not configured") };
  for (const [sortOrder, p] of products.entries()) {
    const categoryId = p.category || "Uncategorized";
    await supabase.from("categories").upsert({ id: categoryId, label: categoryId, is_active: true });
    await supabase.from("products").upsert({
      id: p.id,
      name: p.name,
      tier: p.tier,
      category_id: categoryId,
      platforms: p.platform || [],
      arch: p.arch,
      status: p.status,
      status_label: p.statusLabel,
      rating: p.rating || 0,
      sales: p.sales || 0,
      tagline: p.tagline || "",
      about: p.about || "",
      features: p.features || [],
      is_featured: Boolean(p.featured),
      is_active: true,
      sort_order: sortOrder,
    });
    for (const [variantOrder, k] of (p.keys || []).entries()) {
      await supabase.from("product_variations").upsert({
        id: k.id || undefined,
        product_id: p.id,
        label: k.label,
        price: k.price || 0,
        compare_at: k.compareAt ?? null,
        stock: k.stock ?? null,
        is_best: Boolean(k.best),
        is_active: true,
        sort_order: variantOrder,
      });
    }
  }
  window.CK.PRODUCTS = products;
  return { error: null };
}

declare global {
  interface Window {
    CK: CheapKeyzStore;
    CKData: {
      loadCheapKeyzStore: typeof loadCheapKeyzStore;
      saveSiteSettings: typeof saveSiteSettings;
      saveAppearance: typeof saveAppearance;
      saveProducts: typeof saveProducts;
    };
  }
}

window.CK = window.CK || emptyStore();
window.CKData = { loadCheapKeyzStore, saveSiteSettings, saveAppearance, saveProducts };
