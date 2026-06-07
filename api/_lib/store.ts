import { createClient } from "@supabase/supabase-js";
import type { VercelRequest, VercelResponse } from "@vercel/node";

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.warn("Missing SUPABASE_URL/VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
}

export const adminDb = createClient(supabaseUrl || "", serviceRoleKey || "", {
  auth: { persistSession: false, autoRefreshToken: false },
  db: { schema: "convia" },
});

const DEFAULT_PAYMENT_BADGES = {
  Card: true,
  PayPal: true,
  Crypto: true,
  "Apple Pay": true,
  "Google Pay": false,
  CashApp: true,
  Robux: true,
} as const;

type PaymentName = keyof typeof DEFAULT_PAYMENT_BADGES;

const PAYMENT_BADGE_ORDER = Object.keys(DEFAULT_PAYMENT_BADGES) as PaymentName[];
const hasOwn = (obj: object, key: string) => Object.prototype.hasOwnProperty.call(obj, key);

function isRecord(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function knownPaymentName(value: unknown): PaymentName | null {
  if (typeof value !== "string") return null;
  const name = value.trim();
  if (!name || /^\d+$/.test(name)) return null;
  return hasOwn(DEFAULT_PAYMENT_BADGES, name) ? name as PaymentName : null;
}

function paymentEnabledValue(value: unknown) {
  if (isRecord(value) && hasOwn(value, "enabled")) return value.enabled !== false;
  return value !== false;
}

function normalizePaymentSettings(value: any = {}) {
  const normalized: Record<PaymentName, boolean> = { ...DEFAULT_PAYMENT_BADGES };

  const apply = (name: unknown, enabled: unknown) => {
    const paymentName = knownPaymentName(name);
    if (!paymentName) return;
    normalized[paymentName] = paymentEnabledValue(enabled);
  };

  if (Array.isArray(value)) {
    for (const entry of value) {
      if (typeof entry === "string") apply(entry, true);
      else if (isRecord(entry)) apply(entry.name, entry.enabled);
    }
    return normalized;
  }

  if (isRecord(value)) {
    for (const [name, enabled] of Object.entries(value)) apply(name, enabled);
  }

  return normalized;
}

function paymentBadgesFromSettings(value: any = {}) {
  const settings = normalizePaymentSettings(value);
  return PAYMENT_BADGE_ORDER.filter((name) => settings[name]);
}

function serializePaymentSettings(value: any = {}) {
  const settings = normalizePaymentSettings(value);
  return PAYMENT_BADGE_ORDER.map((name) => ({ name, enabled: Boolean(settings[name]) }));
}

export const emptyStore = (): any => ({
  IS_ADMIN: false,
  PRODUCTS: [],
  CATEGORIES: [{ id: "All", label: "All Products" }],
  PAYMENTS: [],
  FAQ: [],
  SETTINGS: {
    general: { storeName: "Convia", tagline: "", supportEmail: "" },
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

export const sendJson = (res: VercelResponse, status: number, body: unknown) => {
  res.status(status).setHeader("content-type", "application/json");
  res.send(JSON.stringify(body));
};

export const readBody = (req: VercelRequest) => {
  if (!req.body) return {};
  return typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body;
};

type AdminCheck =
  | { ok: true; user: any; role: string | null }
  | { ok: false; status: number; message: string };

export const getBearerToken = (req: VercelRequest) => {
  const header = req.headers.authorization || "";
  const value = Array.isArray(header) ? header[0] : header;
  return value.startsWith("Bearer ") ? value.slice(7) : "";
};

export async function requireAdmin(req: VercelRequest): Promise<AdminCheck> {
  const token = getBearerToken(req);
  if (!token) return { ok: false, status: 401, message: "Missing auth token" };
  const admin = await getAdminFromToken(token);
  if (!admin.ok) return admin;
  return { ok: true, user: admin.user, role: admin.role };
}

export type SessionContext = {
  user: any | null;
  isAdmin: boolean;
  role: string | null;
};

// Resolve the auth user AND whether they are an active admin in a single pass,
// so callers don't repeatedly hit auth.getUser / admin_members.
export async function getSessionContext(token?: string | null): Promise<SessionContext> {
  if (!token) return { user: null, isAdmin: false, role: null };
  const { data, error } = await adminDb.auth.getUser(token);
  if (error || !data.user) return { user: null, isAdmin: false, role: null };

  const user = data.user;
  const discordId = user.app_metadata?.provider_id || user.user_metadata?.provider_id || user.user_metadata?.sub;
  const { data: admin } = await adminDb
    .from("admin_members")
    .select("id, role")
    .eq("is_active", true)
    .or(`user_id.eq.${user.id}${discordId ? `,discord_id.eq.${discordId}` : ""}`)
    .maybeSingle();

  return { user, isAdmin: Boolean(admin), role: admin?.role || null };
}

export async function getAdminFromToken(token: string): Promise<AdminCheck> {
  const ctx = await getSessionContext(token);
  if (!ctx.user) return { ok: false, status: 401, message: "Invalid auth token" };
  if (!ctx.isAdmin) return { ok: false, status: 403, message: "Not an admin" };
  return { ok: true, user: ctx.user, role: ctx.role };
}

type DashboardSection = "overview" | "products" | "tickets" | "appearance" | "settings";

export function normalizeAdminRole(role?: string | null) {
  const value = String(role || "").trim().toLowerCase();
  if (value === "owner") return "Owner";
  if (value === "admin") return "Admin";
  if (value === "support") return "Support";
  return null;
}

export function canAccessDashboardSection(role: string | null | undefined, section: DashboardSection) {
  const normalized = normalizeAdminRole(role);
  if (normalized === "Owner") return true;
  if (normalized === "Admin") return section !== "settings";
  if (normalized === "Support") return section === "tickets";
  return false;
}

export function canManageContent(role?: string | null) {
  return canAccessDashboardSection(role, "products") || canAccessDashboardSection(role, "appearance");
}

export function canManageSettings(role?: string | null) {
  return canAccessDashboardSection(role, "settings");
}

export function canManageAdmins(role?: string | null) {
  return canAccessDashboardSection(role, "settings");
}

export function canPerformAdminAction(role: string | null | undefined, action: string) {
  if (["save-settings", "save-admins"].includes(action)) return canAccessDashboardSection(role, "settings");
  if (action === "save-appearance") return canAccessDashboardSection(role, "appearance");
  if (["save-products", "upload-product-image"].includes(action)) return canAccessDashboardSection(role, "products");
  if (["set-ticket-status", "reply-ticket-admin"].includes(action)) return canAccessDashboardSection(role, "tickets");
  return false;
}

export function displayNameForUser(user: any) {
  return authDisplayName(user);
}

export async function writeDashboardEvent(user: any, eventType: string, body: string, hue?: number) {
  const { error } = await adminDb.from("dashboard_events").insert({
    actor_name: displayNameForUser(user),
    event_type: eventType,
    body,
    hue: hue ?? stableHue(user?.id || displayNameForUser(user)),
  });
  if (error) console.warn("Failed to write dashboard event", error.message || error);
}

export const formatDate = (value?: string | null) => {
  if (!value) return "";
  return new Intl.DateTimeFormat("en", { month: "short", day: "2-digit", year: "numeric" }).format(new Date(value));
};

export const relative = (value?: string | null) => {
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

const authDisplayName = (user: any) =>
  user.user_metadata?.full_name ||
  user.user_metadata?.name ||
  user.user_metadata?.preferred_username ||
  user.user_metadata?.user_name ||
  user.email ||
  "Account";

const authHandle = (user: any) =>
  user.user_metadata?.preferred_username ||
  user.user_metadata?.user_name ||
  user.user_metadata?.name ||
  user.email ||
  "Discord user";

const stableHue = (seed: string) => {
  let h = 285;
  for (const ch of seed || "account") h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
};

const cleanUrl = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const PRODUCT_STATUSES = new Set(["ok", "warn", "down", "custom", "linked", "none"]);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const productStatusForDb = (value: unknown) => {
  const status = typeof value === "string" ? value.trim() : "";
  return PRODUCT_STATUSES.has(status) ? status : "none";
};

const variationIdForDb = (value: unknown) => {
  if (typeof value !== "string") return undefined;
  const id = value.trim();
  return UUID_PATTERN.test(id) ? id : undefined;
};

export const normalizeProduct = (row: any) => {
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
      badge: v.metadata?.badge || "",
      checkoutUrl: cleanUrl(v.metadata?.checkoutUrl),
      metadata: v.metadata || {},
    }));
  const metadata = row.metadata || {};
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
    checkoutUrl: cleanUrl(metadata.checkoutUrl),
    statusLink: cleanUrl(metadata.statusLink),
    metadata,
    featured: row.is_featured,
    visible: row.is_active,
    keys,
    from: keys.length ? Math.min(...keys.map((k: any) => k.price)) : 0,
  };
};

export async function loadStore(token?: string) {
  const store = emptyStore();
  // Resolve the caller once: who they are and whether they're an admin.
  const session = await getSessionContext(token);
  store.IS_ADMIN = session.isAdmin;
  const canViewProducts = canAccessDashboardSection(session.role, "products");
  const canViewOverview = canAccessDashboardSection(session.role, "overview");

  // Only roles with product-tab access may see inactive (hidden) products.
  const productsQuery = canViewProducts
    ? adminDb.from("products").select("*, categories(id,label), product_variations(*)").order("sort_order")
    : adminDb.from("products").select("*, categories(id,label), product_variations(*)").eq("is_active", true).order("sort_order");
  const [settingsRes, categoriesRes, productsRes, incidentsRes] = await Promise.all([
    adminDb.from("site_settings").select("*").eq("id", true).maybeSingle(),
    adminDb.from("categories").select("*").eq("is_active", true).order("sort_order"),
    productsQuery,
    adminDb.from("status_incidents").select("*, products(name)").order("occurred_at", { ascending: false }).limit(20),
  ]);

  if (settingsRes.error) throw settingsRes.error;
  if (categoriesRes.error) throw categoriesRes.error;
  if (productsRes.error) throw productsRes.error;

  const settings = settingsRes.data;
  if (settings) {
    const paymentSettings = normalizePaymentSettings(settings.payments);
    const { redirectUrl: _legacyRedirectUrl, ...storeSettings } = settings.store || {};
    store.SETTINGS = {
      ...store.SETTINGS,
      general: { ...store.SETTINGS.general, ...(settings.general || {}) },
      store: { ...store.SETTINGS.store, ...storeSettings },
      discord: { ...store.SETTINGS.discord, ...(settings.discord || {}) },
      payments: paymentSettings,
    };
    store.APPEARANCE = settings.appearance || {};
    store.PAYMENTS = paymentBadgesFromSettings(paymentSettings);
    store.FAQ = settings.general?.faq || [];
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
  // Dashboard activity feed belongs to the overview tab.
  if (canViewOverview) {
    const eventsRes = await adminDb
      .from("dashboard_events")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);
    store.EVENTS = eventsRes.data || [];
  }

  if (session.user) await attachPrivateData(store, session.user, session.isAdmin, session.role);
  return store;
}

async function profilesForTicketMessages(tickets: any[]) {
  const ids = Array.from(new Set(
    tickets
      .flatMap((ticket: any) => ticket.ticket_messages || [])
      .map((message: any) => message.author_id)
      .filter(Boolean)
  ));
  if (!ids.length) return new Map<string, any>();

  const { data, error } = await adminDb
    .from("profiles")
    .select("id, display_name, discord_handle, email, hue, avatar_url")
    .in("id", ids);
  if (error) throw error;
  return new Map((data || []).map((profile: any) => [profile.id, profile]));
}

function ticketThread(messages: any[], profiles: Map<string, any>, fallbackProfile: any = {}) {
  return (messages || [])
    .sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .map((m: any) => {
      const profile = profiles.get(m.author_id) || (m.author_type === "user" ? fallbackProfile : {});
      const name = profile.display_name || profile.discord_handle || profile.email || (m.author_type === "admin" ? "Admin" : "Customer");
      return {
        from: m.author_type,
        t: relative(m.created_at),
        body: m.body,
        author: {
          id: m.author_id || null,
          type: m.author_type,
          name,
          handle: profile.discord_handle || profile.email || "",
          avatar_url: profile.avatar_url || null,
          hue: profile.hue || stableHue(name),
        },
        avatar_url: profile.avatar_url || null,
      };
    });
}

function adminRowForUser(user: any, role: string | null | undefined, profile: any = {}) {
  const discordId = user.app_metadata?.provider_id || user.user_metadata?.provider_id || user.user_metadata?.sub || null;
  return {
    id: discordId || user.id,
    user_id: user.id,
    discord_id: discordId,
    name: profile?.display_name || authDisplayName(user),
    role: normalizeAdminRole(role) || "Admin",
    you: true,
  };
}

async function attachPrivateData(store: any, user: any, isAdmin: boolean, role?: string | null) {
  // Account data is always scoped to the requesting user — including their own
  // tickets only. Never expose other customers' tickets to a normal account.
  const [profileRes, licensesRes, ordersRes, myTicketsRes] = await Promise.all([
    adminDb.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    adminDb.from("licenses").select("*, products(*), product_variations(*)").eq("user_id", user.id).order("created_at", { ascending: false }),
    adminDb.from("orders").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    adminDb.from("tickets").select("*, products(name), ticket_messages(*)").eq("user_id", user.id).order("updated_at", { ascending: false }),
  ]);

  const profile = profileRes.data;
  const licenses = licensesRes.data || [];
  const orders = ordersRes.data || [];
  const myTickets = myTicketsRes.data || [];
  const myMessageProfiles = await profilesForTicketMessages(myTickets);
  const displayName = profile?.display_name || authDisplayName(user);
  const handle = profile?.discord_handle || profile?.email || authHandle(user);
  const joinedAt = profile?.created_at || user.created_at;

  store.ACCOUNT = {
    user: {
      name: displayName,
      handle,
      tier: profile?.tier || "MEMBER",
      since: formatDate(joinedAt),
      days: joinedAt ? Math.max(0, Math.round((Date.now() - new Date(joinedAt).getTime()) / 86400000)) : 0,
      hue: profile?.hue || stableHue(displayName),
      avatar: profile?.avatar_url || user.user_metadata?.avatar_url || null,
      avatar_url: profile?.avatar_url || user.user_metadata?.avatar_url || null,
    },
    stats: {
      activeKeys: licenses.filter((l: any) => l.status === "active").length,
      purchases: orders.length,
      tickets: myTickets.filter((t: any) => t.status === "open").length,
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
    tickets: myTickets.map((t: any) => {
      const messages = (t.ticket_messages || []).sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      return {
        id: t.id,
        subject: t.subject,
        status: t.status,
        priority: t.priority,
        updated: relative(t.updated_at),
        product: t.products?.name || "General support",
        preview: messages[messages.length - 1]?.body || "",
        thread: ticketThread(messages, myMessageProfiles, profile),
      };
    }),
  };

  if (!isAdmin) return;
  if (!canManageAdmins(role)) {
    store.ADMINS = [adminRowForUser(user, role, profile)];
  }

  // Everything below is ticket-tab data: the full ticket queue across all
  // customers. Normal accounts never receive it.
  if (!canAccessDashboardSection(role, "tickets")) return;

  const canViewSettings = canManageAdmins(role);

  const [allTicketsRes, adminsRes] = await Promise.all([
    adminDb
      .from("tickets")
      .select("*, products(name), ticket_messages(*), profiles(display_name, discord_handle, email, hue, avatar_url)")
      .order("updated_at", { ascending: false }),
    canViewSettings
      ? adminDb.from("admin_members").select("*").eq("is_active", true).order("created_at")
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (allTicketsRes.error) throw allTicketsRes.error;
  if (adminsRes.error) throw adminsRes.error;

  if (canViewSettings) {
    store.ADMINS = (adminsRes.data || []).map((a: any) => ({
      id: a.discord_id || a.user_id,
      user_id: a.user_id,
      discord_id: a.discord_id,
      name: a.display_name || a.discord_id || "Admin",
      role: normalizeAdminRole(a.role) || "Admin",
      you: a.user_id === user.id,
    }));
  }

  const allTickets = allTicketsRes.data || [];
  const allMessageProfiles = await profilesForTicketMessages(allTickets);

  store.TICKETS = allTickets.map((t: any) => {
    const p = t.profiles || {};
    return {
      id: t.id,
      subject: t.subject,
      user: p.display_name || p.discord_handle || p.email || "customer",
      handle: p.discord_handle || p.email || "",
      status: t.status,
      priority: t.priority,
      hue: p.hue || 285,
      avatar: p.avatar_url || null,
      avatar_url: p.avatar_url || null,
      updated: relative(t.updated_at),
      product: t.products?.name || "-",
      thread: ticketThread(t.ticket_messages || [], allMessageProfiles, p),
    };
  });
}

export async function saveSettings(settings: any, appearance?: any) {
  const { redirectUrl: _legacyRedirectUrl, ...storeSettings } = settings.store || {};
  const { clientId: _clientId, gateDashboard: _gateDashboard, ...discordSettings } = settings.discord || {};
  const { currency: _legacyCurrency, ...generalSettings } = settings.general || {};
  return adminDb.from("site_settings").upsert({
    id: true,
    general: generalSettings,
    store: storeSettings,
    discord: discordSettings,
    payments: serializePaymentSettings(settings.payments),
    appearance: appearance || {},
  });
}

export async function saveProducts(products: any[]) {
  for (const [sortOrder, p] of products.entries()) {
    const categoryId = p.category || "Uncategorized";
    const categoryResult = await adminDb.from("categories").upsert({ id: categoryId, label: categoryId, is_active: true });
    if (categoryResult.error) throw categoryResult.error;

    const productMetadata = {
      ...(p.metadata || {}),
      checkoutUrl: cleanUrl(p.checkoutUrl ?? p.metadata?.checkoutUrl),
      statusLink: cleanUrl(p.statusLink ?? p.metadata?.statusLink),
    };
    const productResult = await adminDb.from("products").upsert({
      id: p.id,
      name: p.name,
      tier: p.tier,
      category_id: categoryId,
      platforms: p.platform || [],
      arch: p.arch,
      status: productStatusForDb(p.status),
      status_label: p.statusLabel,
      rating: p.rating || 0,
      sales: p.sales || 0,
      tagline: p.tagline || "",
      about: p.about || "",
      features: p.features || [],
      image_url: p.imageUrl ?? null,
      is_featured: Boolean(p.featured),
      is_active: p.visible !== false,
      sort_order: sortOrder,
      metadata: productMetadata,
    });
    if (productResult.error) throw productResult.error;

    const activeVariationIds: string[] = [];
    for (const [variantOrder, k] of (p.keys || []).entries()) {
      const stock = typeof k.stock === "number" && Number.isFinite(k.stock) ? k.stock : null;
      const variationPayload: Record<string, any> = {
        product_id: p.id,
        label: k.label,
        price: k.price || 0,
        compare_at: k.compareAt ?? null,
        stock,
        is_best: Boolean(k.best),
        is_active: k.visible !== false && k.is_active !== false,
        sort_order: variantOrder,
        metadata: {
          ...(k.metadata || {}),
          badge: k.badge ?? k.metadata?.badge ?? "",
          checkoutUrl: cleanUrl(k.checkoutUrl ?? k.metadata?.checkoutUrl),
        },
      };
      const variationId = variationIdForDb(k.id);
      if (variationId) variationPayload.id = variationId;

      const variationResult = await adminDb.from("product_variations").upsert(variationPayload).select("id").single();
      if (variationResult.error) throw variationResult.error;
      if (variationResult.data?.id && k.visible !== false && k.is_active !== false) {
        activeVariationIds.push(variationResult.data.id);
      }
    }

    const existingRes = await adminDb.from("product_variations").select("id").eq("product_id", p.id);
    if (existingRes.error) throw existingRes.error;
    const staleIds = (existingRes.data || [])
      .map((row: any) => row.id)
      .filter((id: string) => !activeVariationIds.includes(id));
    if (staleIds.length) {
      const inactiveRes = await adminDb.from("product_variations").update({ is_active: false }).in("id", staleIds);
      if (inactiveRes.error) throw inactiveRes.error;
    }
  }
}
