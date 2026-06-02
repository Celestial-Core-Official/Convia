import React from 'react';

import { productStatusView } from "../lib/status-model.js";

/* CheapKeyz - Shop screen (filtering + search) */
function Shop({ go, openProduct }) {
  const { PRODUCTS, CATEGORIES } = window.CK;
  const siteText = window.CK?.APPEARANCE?.siteText || {};
  const products = (PRODUCTS || []).filter((p) => p.visible !== false);
  const [cat, setCat] = React.useState("All");
  const [plat, setPlat] = React.useState("All");
  const [stat, setStat] = React.useState("All");
  const [sort, setSort] = React.useState("popular");
  const [q, setQ] = React.useState("");

  const platforms = ["All", "Universal", "Windows", "macOS", "Android", "iOS"];
  const statuses = [
  { id: "All", label: "Any status" },
  { id: "ok", label: "Undetected" },
  { id: "warn", label: "Updating" },
  { id: "down", label: "Down" }];

  const sorts = [
  { id: "popular", label: "Most popular" },
  { id: "low", label: "Price: low to high" },
  { id: "high", label: "Price: high to low" },
  { id: "rating", label: "Top rated" }];


  const statusExploits = window.CK_STATUS_EXPLOITS || [];
  let list = products.filter((p) =>
  (cat === "All" || p.category === cat) && (
  plat === "All" || productPlatformLabel(p) === "Universal" || (p.platform || []).includes(plat)) && (
  stat === "All" || productStatusView(p, statusExploits).status === stat) && (
  q === "" || (p.name + p.tagline + p.tier).toLowerCase().includes(q.toLowerCase()))
  );
  list = [...list].sort((a, b) => {
    if (sort === "low") return a.from - b.from;
    if (sort === "high") return b.from - a.from;
    if (sort === "rating") return b.rating - a.rating;
    return b.sales - a.sales;
  });

  const reset = () => {setCat("All");setPlat("All");setStat("All");setQ("");setSort("popular");};

  const FilterGroup = ({ title, children }) =>
  <div style={{ paddingBottom: 20, marginBottom: 20, borderBottom: "1px solid var(--border-soft)" }}>
      <div className="eyebrow" style={{ marginBottom: 13 }}>{title}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>{children}</div>
    </div>;

  const Opt = ({ active, onClick, children, count }) =>
  <button onClick={onClick} className="row between"
  style={{
    padding: "8px 11px", borderRadius: "var(--r-xs)", fontSize: 13.5, fontWeight: 500, width: "100%",
    color: active ? "var(--text)" : "var(--text-3)",
    background: active ? "var(--surface-2)" : "transparent",
    border: `1px solid ${active ? "var(--border)" : "transparent"}`,
    transition: "all 0.15s var(--ease)"
  }}
  onMouseEnter={(e) => {if (!active) e.currentTarget.style.color = "var(--text)";}}
  onMouseLeave={(e) => {if (!active) e.currentTarget.style.color = "var(--text-3)";}}>
      <span>{children}</span>
      {count != null && <span className="mono" style={{ fontSize: 11.5, color: "var(--text-4)" }}>{count}</span>}
    </button>;


  return (
    <div className="fade-in">
      {/* page head */}
      <section style={{ position: "relative", overflow: "hidden", borderBottom: "1px solid var(--border-soft)" }}>
        <div className="grid-lines" style={{ position: "absolute", inset: 0, maskImage: "radial-gradient(100% 100% at 50% -20%, #000, transparent 70%)", WebkitMaskImage: "radial-gradient(100% 100% at 50% -20%, #000, transparent 70%)" }} />
        <div className="container" style={{ position: "relative", padding: "54px 28px 38px" }}>
          <Reveal>
            <div className="eyebrow" style={{ marginBottom: 12 }}>Shop · {products.length} products</div>
            <h1 className="display" style={{ fontSize: "var(--ck-heading-size)" }}>{siteText.shopTitle || "Every key, one shop."}</h1>
            <p className="muted" style={{ fontSize: 16, marginTop: 12, maxWidth: 560 }}>
              {siteText.shopSubtitle || "Filter by platform and live status, sort by price, and grab the exact key you need."}
            </p>
          </Reveal>
        </div>
      </section>

      <div className="container ck-shop-layout" style={{ display: "grid", gridTemplateColumns: "248px 1fr", gap: 30, padding: "34px 28px 40px", alignItems: "start" }}>
        {/* sidebar */}
        <aside className="ck-shop-sidebar" style={{ position: "sticky", top: 84 }}>
          <div className="row between" style={{ marginBottom: 18 }}>
            <span className="row gap-sm" style={{ fontWeight: 600, fontSize: 14 }}><Icon name="filter" size={16} /> Filters</span>
            <button onClick={reset} className="mono" style={{ fontSize: 11.5, color: "var(--text-3)" }}>Reset</button>
          </div>
          <FilterGroup title="Category">
            {CATEGORIES.map((c) =>
            <Opt key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}
            count={c.id === "All" ? products.length : products.filter((p) => p.category === c.id).length}>
                {c.label}
              </Opt>
            )}
          </FilterGroup>
          <FilterGroup title="Platform">
            {platforms.map((pl) =>
            <Opt key={pl} active={plat === pl} onClick={() => setPlat(pl)}>{pl === "All" ? "Any platform" : pl}</Opt>
            )}
          </FilterGroup>
          <FilterGroup title="Status">
            {statuses.map((s) =>
            <Opt key={s.id} active={stat === s.id} onClick={() => setStat(s.id)}>{s.label}</Opt>
            )}
          </FilterGroup>
          <div className="card" style={{ padding: 16, background: "var(--surface)" }}>
            <div className="row gap-sm" style={{ color: "var(--accent-hi)" }}><Icon name="shield" size={16} /><span style={{ fontWeight: 600, fontSize: 13.5, color: "var(--text)" }}>Buyer protection</span></div>
            <p className="muted" style={{ fontSize: 12.5, lineHeight: 1.55, marginTop: 8 }}>Every purchase is covered. Key fails, you get a free replacement.</p>
          </div>
        </aside>

        {/* main */}
        <div>
          {/* toolbar */}
          <div className="row between ck-shop-toolbar" style={{ marginBottom: 20, gap: 14 }}>
            <div className="row ck-shop-search" style={{ position: "relative", flex: 1, maxWidth: 380 }}>
              <Icon name="search" size={16} style={{ position: "absolute", left: 13, color: "var(--text-3)" }} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…"
              style={{
                width: "100%", height: 42, padding: "0 14px 0 38px", borderRadius: "var(--r-sm)",
                background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)", fontSize: 14, outline: "none"
              }}
              onFocus={(e) => e.target.style.borderColor = "var(--accent-line)"}
              onBlur={(e) => e.target.style.borderColor = "var(--border)"} />
            </div>
            <div className="row gap-sm ck-shop-sort">
              <span className="faint" style={{ fontSize: 13 }}>{list.length} results</span>
              <div style={{ position: "relative" }}>
                <select value={sort} onChange={(e) => setSort(e.target.value)}
                style={{
                  height: 42, padding: "0 34px 0 14px", borderRadius: "var(--r-sm)", appearance: "none",
                  background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)", fontSize: 13.5, cursor: "pointer", outline: "none"
                }}>
                  {sorts.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
                <Icon name="chevron" size={15} style={{ position: "absolute", right: 11, top: 13, color: "var(--text-3)", pointerEvents: "none" }} />
              </div>
            </div>
          </div>

          {/* active chips */}
          {(cat !== "All" || plat !== "All" || stat !== "All" || q) &&
          <div className="row" style={{ gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
              {cat !== "All" && <Chip onClear={() => setCat("All")}>{cat}</Chip>}
              {plat !== "All" && <Chip onClear={() => setPlat("All")}>{plat}</Chip>}
              {stat !== "All" && <Chip onClear={() => setStat("All")}>{statuses.find((s) => s.id === stat).label}</Chip>}
              {q && <Chip onClear={() => setQ("")}>“{q}”</Chip>}
            </div>
          }

          {list.length === 0 ?
          <div className="card" style={{ padding: "60px 20px", textAlign: "center" }}>
              <div style={{ display: "grid", placeItems: "center", marginBottom: 14 }}><Sparkle size={28} color="var(--text-4)" /></div>
              <div style={{ fontWeight: 600, fontSize: 16 }}>No products match those filters</div>
              <p className="muted" style={{ fontSize: 14, marginTop: 6 }}>Try widening your search.</p>
              <button className="btn btn-ghost btn-sm" style={{ marginTop: 16 }} onClick={reset}>Clear filters</button>
            </div> :

          <div className="ck-shop-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
              {list.map((p, i) =>
            <Reveal key={p.id} y={28} delay={(i % 3) * 70} style={{ height: "100%" }}>
              <ProductCard p={p} index={i} onOpen={openProduct} />
            </Reveal>
            )}
            </div>
          }
        </div>
      </div>
    </div>);

}

function Chip({ children, onClear }) {
  const label = typeof children === "string" ? children.replace(/[“”]/g, "") : "filter";
  return (
    <span className="row gap-sm" style={{
      fontSize: 12.5, padding: "6px 8px 6px 12px", borderRadius: "var(--r-pill)",
      background: "var(--surface-2)", border: "1px solid var(--border)", color: "var(--text-2)"
    }}>
      {children}
      <button
        onClick={onClear}
        aria-label={`Remove ${label} filter`}
        title={`Remove ${label} filter`}
        style={{ display: "grid", placeItems: "center", width: 16, height: 16, borderRadius: 999, color: "var(--text-3)" }}
      >
        <Icon name="plus" size={13} style={{ transform: "rotate(45deg)" }} />
      </button>
    </span>);

}

Object.assign(window, { Shop });
