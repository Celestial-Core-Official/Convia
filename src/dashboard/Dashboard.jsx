import React from 'react';

/* Convia - Admin Dashboard (shell + overview)
   Modern sidebar-driven control panel.
   Sections: Overview, Products, Tickets, Appearance, Settings.
   Shared styling lives in the <style> block here (class prefix: dsh-).
*/

function AdminDashboard({ go, logout }) {
  const [view, setView] = React.useState("overview");
  const [siteConfig, setSiteConfig] = React.useState(() => {
    const def = getDefaultConfig();
    const s = window.CK?.APPEARANCE || {};
    // deep-merge each group so newly-added options always have a default
    const merged = { ...def };
    for (const k of Object.keys(def)) merged[k] = { ...def[k], ...(s[k] || {}) };
    return merged;
  });

  React.useEffect(() => {
    window.CK.APPEARANCE = siteConfig;
    window.dispatchEvent(new CustomEvent("Convia:appearance", { detail: siteConfig }));
  }, [siteConfig]);

  const me = (window.CK?.ADMINS || []).find((a) => a.you) || {};
  const role = dashboardRole(me.role);
  const nav = [
    { id: "overview",   label: "Overview",    icon: "grid" },
    { id: "products",   label: "Products",    icon: "key" },
    { id: "tickets",    label: "Tickets",     icon: "headset", badge: (window.CK?.TICKETS || []).filter((t) => t.status === "open").length || null },
    { id: "appearance", label: "Appearance",  icon: "sparkle" },
    { id: "settings",   label: "Settings",    icon: "gauge" },
  ].filter((n) => canAccessDashboardSection(role, n.id));
  const canAccess = React.useCallback((section) => canAccessDashboardSection(role, section), [role]);

  React.useEffect(() => {
    if (!nav.some((n) => n.id === view)) setView(nav[0]?.id || "overview");
  }, [role, view]);

  const activeLabel = nav.find((n) => n.id === view)?.label || "Overview";

  // Identify the signed-in admin: name + Discord avatar from their own profile
  // (ACCOUNT.user), role from the admin roster entry flagged `you`.
  const acct = window.CK?.ACCOUNT?.user || {};
  const meName = acct.name || me.name || "Admin";
  const meRole = role;
  const meAvatar = acct.avatar || null;
  const meInitial = (meName[0] || "A").toUpperCase();

  return (
    <div className="dsh">
      <DashStyles />

      <header className="dsh-top">
        <div className="dsh-brand">
          <LogoMark size={26} />
          <div className="dsh-brand-word"><b>Con</b><span>via</span></div>
          <span className="dsh-brand-tag">ADMIN</span>
        </div>
        <div className="dsh-top-center">
          <div className="dsh-top-crumb">Dashboard / {activeLabel}</div>
          <h1 className="dsh-top-title">{activeLabel}</h1>
        </div>
        <div className="dsh-top-right">
          <div className="dsh-admin">
            <div className="dsh-admin-av">
              {meAvatar
                ? <img src={meAvatar} alt={meName} referrerPolicy="no-referrer" />
                : meInitial}
            </div>
            <div className="dsh-admin-meta">
              <div className="dsh-admin-name">{meName}</div>
              <div className="dsh-admin-role">{meRole}</div>
            </div>
          </div>
        </div>
      </header>

      <div className="dsh-layout">
      {/* ---------------- Sidebar ---------------- */}
      <aside className="dsh-side">
        <nav className="dsh-nav">
          <div className="dsh-nav-label">Manage</div>
          {nav.map((n) => (
            <button key={n.id} className={`dsh-navitem ${view === n.id ? "active" : ""}`} onClick={() => setView(n.id)}>
              <Icon name={n.icon} size={18} />
              <span>{n.label}</span>
              {n.badge && <span className="dsh-navbadge">{n.badge}</span>}
            </button>
          ))}
        </nav>

        <div className="dsh-side-foot">
          <button className="dsh-navitem" onClick={() => go("home")}>
            <Icon name="arrowUR" size={18} /><span>View site</span>
          </button>
          <button className="dsh-navitem danger" onClick={logout}>
            <Icon name="logout" size={18} /><span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* ---------------- Main ---------------- */}
      <div className="dsh-main">
        <main className="dsh-body">
          {view === "overview"   && canAccess("overview") && <DashOverview siteConfig={siteConfig} setView={setView} canAccess={canAccess} />}
          {view === "products"   && canAccess("products") && <DashProducts />}
          {view === "tickets"    && canAccess("tickets") && <DashTickets />}
          {view === "appearance" && canAccess("appearance") && <DashAppearance siteConfig={siteConfig} setSiteConfig={setSiteConfig} />}
          {view === "settings"   && canAccess("settings") && <DashSettings currentRole={role} />}
        </main>
      </div>
      </div>
    </div>
  );
}

function dashboardRole(role) {
  const value = String(role || "Admin").trim().toLowerCase();
  if (value === "owner") return "Owner";
  if (value === "support") return "Support";
  return "Admin";
}

function canAccessDashboardSection(role, section) {
  if (section === "overview") return true;
  if (role === "Owner") return true;
  if (role === "Admin") return section !== "settings";
  if (role === "Support") return section === "tickets";
  return false;
}

/* =========================================================
   OVERVIEW
   ========================================================= */
function DashOverview({ siteConfig, setView, canAccess = () => true }) {
  const [range, setRange] = React.useState("12w");
  const [showAllActivity, setShowAllActivity] = React.useState(false);
  const [productOrder, setProductOrder] = React.useState("sales");
  const allProducts = window.CK?.PRODUCTS || [];
  const events = window.CK?.EVENTS || [];
  const kpis = [
    { label: "Revenue (30d)", value: "$0", delta: "live", up: true,  icon: "wallet" },
    { label: "Orders (30d)",  value: "0",  delta: "live", up: true,  icon: "cart" },
    { label: "Active keys",   value: "0",  delta: "live", up: true,  icon: "key" },
    { label: "Open tickets",  value: String((window.CK?.TICKETS || []).filter((t) => t.status === "open").length), delta: "live", up: true, icon: "headset" },
  ];
  const metricBars = window.CK?.METRICS?.revenueBarsByRange || {};
  const bars = metricBars[range] || window.CK?.METRICS?.revenueBars || [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5];
  const recent = events.map((e) => ({
    who: e.actor_name || "System",
    what: e.body || "updated the dashboard",
    amt: e.amount == null ? null : `$${Number(e.amount).toFixed(2)}`,
    t: e.created_at ? new Date(e.created_at).toLocaleString() : "",
    hue: e.hue || 285,
  }));
  const orderedProducts = [...allProducts]
    .sort((a, b) => productOrder === "sales"
      ? Number(b.sales || 0) - Number(a.sales || 0)
      : String(a.name || "").localeCompare(String(b.name || "")))
    .slice(0, 5);
  const quickActions = [
    { view: "products", icon: "key", label: "Edit products" },
    { view: "tickets", icon: "headset", label: "Reply to tickets" },
    { view: "appearance", icon: "sparkle", label: "Customize look" },
    { view: "settings", icon: "gauge", label: "Site settings" },
  ].filter((action) => canAccess(action.view));

  return (
    <div className="dsh-grid-12">
      {/* KPI cards */}
      {kpis.map((k, i) => (
        <div key={i} className="dsh-card dsh-kpi" style={{ gridColumn: "span 3" }}>
          <div className="dsh-kpi-top">
            <span className="dsh-kpi-ic"><Icon name={k.icon} size={16} /></span>
            <span className={`dsh-delta ${k.up ? "up" : "down"}`}>{k.delta}</span>
          </div>
          <div className="dsh-kpi-val">{k.value}</div>
          <div className="dsh-kpi-lab">{k.label}</div>
        </div>
      ))}

      {/* Revenue chart */}
      <div className="dsh-card" style={{ gridColumn: "span 8" }}>
        <div className="dsh-card-head">
          <div>
            <div className="dsh-card-title">Revenue</div>
            <div className="dsh-card-sub">Last 12 weeks</div>
          </div>
          <div className="dsh-seg">
            {["12w", "6m", "1y"].map((r) => (
              <button key={r} className={range === r ? "active" : ""} onClick={() => setRange(r)}>{r}</button>
            ))}
          </div>
        </div>
        <div className="dsh-chart">
          {bars.map((h, i) => (
            <div key={i} className="dsh-bar" style={{ height: h + "%" }}><span /></div>
          ))}
        </div>
      </div>

      {/* Quick actions */}
      <div className="dsh-card" style={{ gridColumn: "span 4" }}>
        <div className="dsh-card-head"><div className="dsh-card-title">Quick actions</div></div>
        <div className="dsh-qa">
          {quickActions.map((action) => (
            <button key={action.view} className="dsh-qa-btn" onClick={() => setView(action.view)}><Icon name={action.icon} size={16} /> {action.label}</button>
          ))}
        </div>
      </div>

      {/* Recent activity */}
      <div className="dsh-card" style={{ gridColumn: "span 7" }}>
        <div className="dsh-card-head">
          <div className="dsh-card-title">Recent activity</div>
          <button className="dsh-link" onClick={() => setShowAllActivity((v) => !v)}>{showAllActivity ? "Show less" : "View all"}</button>
        </div>
        <div className="dsh-feed">
          {(showAllActivity ? recent : recent.slice(0, 5)).map((r, i) => (
            <div key={i} className="dsh-feed-row">
              <div className="dsh-feed-av" style={{ background: `linear-gradient(150deg, oklch(0.62 0.19 ${r.hue}), oklch(0.45 0.15 ${r.hue}))` }}>{(r.who[0] || "S").toUpperCase()}</div>
              <div className="dsh-feed-mid">
                <div className="dsh-feed-line"><b>{r.who}</b> {r.what}</div>
                <div className="dsh-feed-t">{r.t}</div>
              </div>
              {r.amt && <div className={`dsh-feed-amt ${r.amt.startsWith("-") ? "neg" : ""}`}>{r.amt}</div>}
            </div>
          ))}
        </div>
      </div>

      {/* Top products */}
      <div className="dsh-card" style={{ gridColumn: "span 5" }}>
        <div className="dsh-card-head">
          <div>
            <div className="dsh-card-title">Top products</div>
            <div className="dsh-card-sub">Ordered by {productOrder === "sales" ? "sales" : "name"}</div>
          </div>
          <div className="dsh-head-actions">
            <div className="dsh-seg">
              <button className={productOrder === "sales" ? "active" : ""} onClick={() => setProductOrder("sales")}>Sales</button>
              <button className={productOrder === "name" ? "active" : ""} onClick={() => setProductOrder("name")}>Name</button>
            </div>
            <button className="dsh-link" onClick={() => setView("products")}>Manage</button>
          </div>
        </div>
        <div className="dsh-toplist">
          {orderedProducts.map((p, i) => (
            <div key={p.id} className="dsh-top-row">
              <span className="dsh-top-rank">{i + 1}</span>
              <span className="dsh-top-name">{p.name}</span>
              <StatusBadge status={p.status} label={p.statusLabel} />
              <span className="dsh-top-sales mono">{p.sales.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   Shared dashboard styles
   ========================================================= */
function DashStyles() {
  return (
    <style>{`
      .dsh { display: flex; flex-direction: column; min-height: 100vh; background: var(--bg); color: var(--text); }
      .dsh-layout { display: flex; flex: 1; min-height: 0; }

      /* ---- sidebar ---- */
      .dsh-side {
        width: 250px; flex-shrink: 0; position: sticky; top: 70px; height: calc(100vh - 70px);
        display: flex; flex-direction: column;
        background: oklch(0.155 0.006 274);
        border-right: 1px solid var(--border-soft);
        padding: 20px 14px;
      }
      .dsh-brand { display: flex; align-items: center; gap: 9px; padding: 6px 8px 22px; }
      .dsh-brand-word { font-weight: 700; font-size: 16px; letter-spacing: -0.03em; }
      .dsh-brand-word b { font-weight: 700; } .dsh-brand-word span { color: var(--text-3); }
      .dsh-brand-tag {
        margin-left: auto; font-family: var(--mono); font-size: 9px; letter-spacing: 0.16em;
        color: var(--accent-hi); background: var(--accent-soft); border: 1px solid var(--accent-line);
        padding: 3px 7px; border-radius: var(--r-xs);
      }
      .dsh-nav { display: flex; flex-direction: column; gap: 3px; }
      .dsh-nav-label {
        font-family: var(--mono); font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase;
        color: var(--text-4); padding: 10px 10px 8px;
      }
      .dsh-navitem {
        display: flex; align-items: center; gap: 11px; width: 100%; text-align: left;
        padding: 10px 12px; border-radius: var(--r-sm); font-size: 14px; font-weight: 500;
        color: var(--text-3); transition: all 0.15s var(--ease); position: relative;
      }
      .dsh-navitem:hover { color: var(--text); background: var(--surface); }
      .dsh-navitem.active { color: var(--text); background: var(--surface-2); }
      .dsh-navitem.active::before {
        content: ""; position: absolute; left: -14px; top: 50%; transform: translateY(-50%);
        width: 3px; height: 18px; border-radius: 2px; background: var(--accent);
      }
      .dsh-navitem.active svg { color: var(--accent-hi); }
      .dsh-navitem.danger:hover { color: var(--down); background: var(--down-bg); }
      .dsh-navbadge {
        margin-left: auto; font-family: var(--mono); font-size: 10.5px; font-weight: 600;
        min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; display: grid; place-items: center;
        background: var(--accent); color: var(--accent-ink);
      }
      .dsh-side-foot { margin-top: auto; display: flex; flex-direction: column; gap: 3px; padding-top: 14px; border-top: 1px solid var(--border-soft); }

      /* ---- main ---- */
      .dsh-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
      .dsh-top {
        height: 70px; flex-shrink: 0; position: sticky; top: 0; z-index: 20;
        width: 100%; box-sizing: border-box;
        display: flex; align-items: center; justify-content: space-between; gap: 20px;
        padding: 0 24px; border-bottom: 1px solid var(--border-soft);
        background: oklch(0.135 0.006 274 / 0.85); backdrop-filter: blur(14px);
      }
      .dsh-top-center { flex: 1; min-width: 0; }
      .dsh-top-right { margin-left: auto; }
      .dsh-top-crumb { font-family: var(--mono); font-size: 11px; color: var(--text-4); letter-spacing: 0.04em; }
      .dsh-top-title { font-size: 21px; font-weight: 700; letter-spacing: -0.03em; margin-top: 2px; }
      .dsh-top-right { display: flex; align-items: center; gap: 12px; }
      .dsh-search {
        display: flex; align-items: center; gap: 9px; height: 40px; padding: 0 14px; width: 240px;
        background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-sm); color: var(--text-3);
      }
      .dsh-search input { background: none; border: none; outline: none; color: var(--text); font-size: 13.5px; width: 100%; }
      .dsh-iconbtn {
        width: 40px; height: 40px; display: grid; place-items: center; border-radius: var(--r-sm);
        border: 1px solid var(--border); background: var(--surface); color: var(--text-2); transition: all 0.15s var(--ease);
      }
      .dsh-iconbtn:hover { background: var(--surface-2); color: var(--text); }
      .dsh-admin { display: flex; align-items: center; gap: 10px; padding-left: 6px; }
      .dsh-admin-av { width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center; font-weight: 700; color: #fff; background: linear-gradient(150deg, var(--accent-hi), var(--accent-dim)); overflow: hidden; flex-shrink: 0; }
      .dsh-admin-av img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .dsh-admin-name { font-size: 13.5px; font-weight: 600; }
      .dsh-admin-role { font-family: var(--mono); font-size: 11px; color: var(--text-4); }
      .dsh-body { padding: 28px 30px 60px; }

      /* ---- grid + cards ---- */
      .dsh-grid-12 { display: grid; grid-template-columns: repeat(12, 1fr); gap: 18px; }
      .dsh-card {
        background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg);
        padding: 20px; transition: border-color 0.2s var(--ease);
      }
      .dsh-card:hover { border-color: var(--border); }
      .dsh-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
      .dsh-card-title { font-size: 15px; font-weight: 600; letter-spacing: -0.01em; }
      .dsh-card-sub { font-size: 12px; color: var(--text-3); margin-top: 2px; }
      .dsh-link { font-size: 12.5px; color: var(--text-3); font-weight: 500; transition: color 0.15s; }
      .dsh-link:hover { color: var(--accent-hi); }
      .dsh-head-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }

      /* ---- KPI ---- */
      .dsh-kpi { display: flex; flex-direction: column; gap: 0; }
      .dsh-kpi-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
      .dsh-kpi-ic { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: var(--surface-2); border: 1px solid var(--border-soft); color: var(--text-2); }
      .dsh-delta { font-family: var(--mono); font-size: 11.5px; font-weight: 600; padding: 3px 7px; border-radius: var(--r-xs); }
      .dsh-delta.up { color: var(--ok); background: var(--ok-bg); }
      .dsh-delta.down { color: var(--down); background: var(--down-bg); }
      .dsh-kpi-val { font-size: 28px; font-weight: 700; letter-spacing: -0.03em; }
      .dsh-kpi-lab { font-size: 12.5px; color: var(--text-3); margin-top: 3px; }

      /* ---- segmented ---- */
      .dsh-seg { display: flex; gap: 2px; background: var(--surface-2); border: 1px solid var(--border-soft); border-radius: var(--r-sm); padding: 3px; }
      .dsh-seg button { font-family: var(--mono); font-size: 11.5px; padding: 5px 11px; border-radius: var(--r-xs); color: var(--text-3); font-weight: 500; }
      .dsh-seg button.active { background: var(--surface-3); color: var(--text); }

      /* ---- chart ---- */
      .dsh-chart { display: flex; align-items: flex-end; gap: 10px; height: 200px; padding-top: 10px; }
      .dsh-bar { flex: 1; background: var(--surface-2); border-radius: 6px 6px 0 0; position: relative; display: flex; align-items: flex-end; min-height: 6px; transition: all 0.2s var(--ease); }
      .dsh-bar span { display: block; width: 100%; height: 100%; border-radius: 6px 6px 0 0; background: linear-gradient(180deg, var(--accent-hi), var(--accent-dim)); opacity: 0.85; transition: opacity 0.2s; }
      .dsh-bar:hover span { opacity: 1; }

      /* ---- quick actions ---- */
      .dsh-qa { display: flex; flex-direction: column; gap: 9px; }
      .dsh-qa-btn { display: flex; align-items: center; gap: 11px; padding: 12px 14px; border-radius: var(--r-sm); background: var(--surface-2); border: 1px solid var(--border-soft); color: var(--text-2); font-size: 13.5px; font-weight: 500; transition: all 0.15s var(--ease); }
      .dsh-qa-btn:hover { background: var(--surface-3); border-color: var(--border); color: var(--text); transform: translateX(2px); }
      .dsh-qa-btn svg { color: var(--accent-hi); }

      /* ---- feed ---- */
      .dsh-feed { display: flex; flex-direction: column; }
      .dsh-feed-row { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--border-soft); }
      .dsh-feed-row:last-child { border-bottom: none; }
      .dsh-feed-av { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; font-size: 14px; color: #fff; flex-shrink: 0; }
      .dsh-feed-mid { flex: 1; min-width: 0; }
      .dsh-feed-line { font-size: 13.5px; color: var(--text-2); } .dsh-feed-line b { color: var(--text); font-weight: 600; }
      .dsh-feed-t { font-family: var(--mono); font-size: 11px; color: var(--text-4); margin-top: 2px; }
      .dsh-feed-amt { font-family: var(--mono); font-size: 13.5px; font-weight: 600; color: var(--ok); }
      .dsh-feed-amt.neg { color: var(--down); }

      /* ---- top list ---- */
      .dsh-toplist { display: flex; flex-direction: column; }
      .dsh-top-row { display: flex; align-items: center; gap: 12px; padding: 11px 0; border-bottom: 1px solid var(--border-soft); }
      .dsh-top-row:last-child { border-bottom: none; }
      .dsh-top-rank { font-family: var(--mono); font-size: 12px; color: var(--text-4); width: 16px; }
      .dsh-top-name { font-weight: 600; font-size: 14px; flex: 1; }
      .dsh-top-sales { font-size: 12.5px; color: var(--text-3); }

      /* ---- shared form atoms (used by sub-sections) ---- */
      .dsh-field { margin-bottom: 16px; }
      .dsh-field:last-child { margin-bottom: 0; }
      .dsh-label { display: block; font-size: 12px; font-weight: 500; color: var(--text-2); margin-bottom: 7px; letter-spacing: 0.02em; }
      .dsh-input, .dsh-select, .dsh-textarea {
        width: 100%; padding: 10px 13px; background: var(--surface-2); border: 1px solid var(--border);
        border-radius: var(--r-sm); color: var(--text); font-family: inherit; font-size: 13.5px; transition: all 0.15s var(--ease);
      }
      .dsh-textarea { resize: vertical; min-height: 90px; line-height: 1.55; }
      .dsh-input:focus, .dsh-select:focus, .dsh-textarea:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
      .dsh-btn {
        display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 40px; padding: 0 18px;
        border-radius: var(--r-sm); font-size: 13.5px; font-weight: 600; transition: all 0.16s var(--ease); white-space: nowrap;
      }
      .dsh-btn-accent { background: linear-gradient(180deg, var(--accent-hi), var(--accent)); color: var(--accent-ink); box-shadow: 0 1px 0 oklch(1 0 0 / 0.18) inset, 0 8px 22px -10px var(--accent-glow); }
      .dsh-btn-accent:hover { filter: brightness(1.08); transform: translateY(-1px); }
      .dsh-btn-ghost { background: var(--surface-2); border: 1px solid var(--border); color: var(--text); }
      .dsh-btn-ghost:hover { background: var(--surface-3); border-color: var(--border-strong); }
      .dsh-btn-danger { background: transparent; border: 1px solid var(--down); color: var(--down); }
      .dsh-btn-danger:hover { background: var(--down-bg); }
      .dsh-btn-sm { height: 34px; padding: 0 13px; font-size: 12.5px; }

      /* toggle */
      .dsh-toggle { width: 46px; height: 26px; border-radius: 13px; background: var(--surface-3); border: 1px solid var(--border); position: relative; cursor: pointer; transition: all 0.18s var(--ease); flex-shrink: 0; }
      .dsh-toggle.on { background: var(--accent-soft); border-color: var(--accent-line); }
      .dsh-toggle::after { content: ""; position: absolute; width: 20px; height: 20px; border-radius: 50%; top: 2px; left: 2px; background: var(--text-3); transition: all 0.18s var(--ease); }
      .dsh-toggle.on::after { left: 22px; background: var(--accent-hi); }

      @media (max-width: 1080px) {
        .dsh-grid-12 > .dsh-card { grid-column: span 6 !important; }
      }
      @media (max-width: 760px) {
        .dsh-side { display: none; }
        .dsh-top { gap: 12px; padding: 0 16px; }
        .dsh-brand-word, .dsh-brand-tag, .dsh-admin-meta { display: none; }
        .dsh-top-title { font-size: 18px; }
        .dsh-body { padding: 20px 16px 48px; }
        .dsh-grid-12 > .dsh-card { grid-column: span 12 !important; }
        .dsh-search { display: none; }
      }
    `}</style>
  );
}

/* ---- default config + schemes (shared with Appearance) ---- */
function getDefaultConfig() {
  return {
    colors: {
      accent: "#0ea5e9", accentBright: "#7dd3fc", accentDim: "#0369a1",
      bg: "#0c1620", surface: "#13212e", surface2: "#1b2c3c", border: "#29465d",
      text: "#f5f5f7", textSecondary: "#b3b2bd", textTertiary: "#76757f",
      success: "#34d399", warning: "#fbbf24", danger: "#f87171",
    },
    typography: { fontFamily: "Geist, system-ui, sans-serif", headingSize: 40, bodySize: 15, letterSpacing: 0, lineHeight: 1.55, fontWeight: "400", radius: 14 },
    siteText: {
      heroTitle: "Premium Roblox keys, delivered instantly.",
      heroSubtitle: "Top-tier executors and key systems with live status on every product.",
      shopTitle: "Browse the catalog",
      shopSubtitle: "Find the perfect key for your game.",
      announcement: "🎉 20% off all lifetime keys this week - use code FOREVER",
      footerNote: "For educational use. Play responsibly.",
    },
    background: {
      type: "gradient",                 // solid | gradient | radial | conic | mesh | animated | image
      color1: "#0c1620", color2: "#0e3a5f", color3: "#0891b2",
      gradientAngle: 180,
      radialPos: "top",                 // top | center | bottom | left | right
      animatedSpeed: 12,                // seconds per cycle
      imageUrl: "", imageBlur: 0, imageDim: 40,
      pattern: "none",                  // none|dots|grid|linesH|linesV|diagonal|crosshatch|checker|plus|waves|noise
      patternColor: "#ffffff",
      patternSize: 22,
      patternOpacity: 0.05,
      vignette: false, vignetteStrength: 40,
    },
    effects: {
      // surface / motion toggles
      glassNav: true, glowButtons: true, cardHoverLift: true, animations: true,
      grain: false, scanlines: false, vignette: false, cursorGlow: false,
      neonText: false, gradientBorders: false, shimmer: false, meshGlow: false,
      parallax: false, smoothScroll: true,
      // numeric fine-tuning
      animationSpeed: 1, glowIntensity: 50, shadowDepth: 50, borderWidth: 1,
      grainAmount: 6, vignetteStrength: 40,
      saturation: 100, contrast: 100, brightness: 100, hueRotate: 0,
      radius: 14,
    },
    advanced: { customCSS: "" },
  };
}

const colorSchemes = {
  // ---- Standard ----
  Violet:   { accent: "#7c3aed", accentBright: "#b794f6", accentDim: "#5b21b6", bg: "#1a1a1a", surface: "#222127", surface2: "#2c2b33" },
  Ocean:    { accent: "#0ea5e9", accentBright: "#7dd3fc", accentDim: "#0369a1", bg: "#0c1620", surface: "#13212e", surface2: "#1b2c3c" },
  Emerald:  { accent: "#10b981", accentBright: "#6ee7b7", accentDim: "#047857", bg: "#0c1713", surface: "#12211b", surface2: "#1a2e25" },
  Crimson:  { accent: "#ef4444", accentBright: "#fca5a5", accentDim: "#b91c1c", bg: "#1a1011", surface: "#241718", surface2: "#2f1f20" },
  Amber:    { accent: "#f59e0b", accentBright: "#fcd34d", accentDim: "#b45309", bg: "#171310", surface: "#211b14", surface2: "#2c241b" },
  Rose:     { accent: "#f43f5e", accentBright: "#fda4af", accentDim: "#be123c", bg: "#1a1013", surface: "#24171b", surface2: "#301d23" },
  Midnight: { accent: "#6366f1", accentBright: "#a5b4fc", accentDim: "#4338ca", bg: "#0e0f1a", surface: "#161827", surface2: "#1f2233" },
  Cyber:    { accent: "#d946ef", accentBright: "#f0abfc", accentDim: "#a21caf", bg: "#120a18", surface: "#1b1024", surface2: "#251531" },
  Gold:     { accent: "#eab308", accentBright: "#fde047", accentDim: "#a16207", bg: "#16140c", surface: "#201d12", surface2: "#2b271a" },
  Mint:     { accent: "#14b8a6", accentBright: "#5eead4", accentDim: "#0f766e", bg: "#0c1614", surface: "#12211e", surface2: "#1a2e2a" },
  Coral:    { accent: "#ff6b5e", accentBright: "#ffa99e", accentDim: "#d9402f", bg: "#19110f", surface: "#231916", surface2: "#2f211d" },
  Mono:     { accent: "#e5e5e5", accentBright: "#ffffff", accentDim: "#a3a3a3", bg: "#141414", surface: "#1e1e1e", surface2: "#282828" },

  // ---- Holiday ----
  "New Year":      { accent: "#ffd700", accentBright: "#ffe770", accentDim: "#c9a400", bg: "#0c0c0e", surface: "#161618", surface2: "#202024" },
  Valentine:       { accent: "#ff5d8f", accentBright: "#ffa6c1", accentDim: "#d12d63", bg: "#1a0e14", surface: "#25161d", surface2: "#321e28" },
  "St. Patrick's": { accent: "#2ecc71", accentBright: "#7ee2a8", accentDim: "#1e9e54", bg: "#0b160e", surface: "#112018", surface2: "#182d20" },
  Easter:          { accent: "#b794f6", accentBright: "#d6bcfa", accentDim: "#9061d9", bg: "#15131a", surface: "#1e1b26", surface2: "#282433" },
  "July 4th":      { accent: "#3b82f6", accentBright: "#93c5fd", accentDim: "#dc2626", bg: "#0c1018", surface: "#15192a", surface2: "#1d2438" },
  Halloween:       { accent: "#ff7518", accentBright: "#ffab5e", accentDim: "#c1440b", bg: "#120c18", surface: "#1b1024", surface2: "#261634" },
  Thanksgiving:    { accent: "#d2691e", accentBright: "#e8a96a", accentDim: "#a0490f", bg: "#15100b", surface: "#1f1810", surface2: "#2a2016" },
  Christmas:       { accent: "#e63946", accentBright: "#ff8a93", accentDim: "#b21e2c", bg: "#0c1610", surface: "#122019", surface2: "#1a2e23" },
  Winter:          { accent: "#38bdf8", accentBright: "#a5e8ff", accentDim: "#0a7ea4", bg: "#0c1218", surface: "#121a22", surface2: "#1a2530" },
};

// Which schemes belong to the "Holiday" group in the picker.
const holidaySchemeNames = ["New Year", "Valentine", "St. Patrick's", "Easter", "July 4th", "Halloween", "Thanksgiving", "Christmas", "Winter"];

Object.assign(window, { AdminDashboard, getDefaultConfig, colorSchemes, holidaySchemeNames });
