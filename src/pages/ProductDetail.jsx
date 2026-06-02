import React from 'react';

import { checkoutUrlForProduct } from "../lib/product-model.js";
import { productPlatformLabel, productStatusView } from "../lib/status-model.js";

/* CheapKeyz - Product detail screen */
function ProductDetail({ product, go, openProduct }) {
  const { PRODUCTS } = window.CK;
  const p = product;
  const publicProducts = (PRODUCTS || []).filter((x) => x.visible !== false || window.CK?.IS_ADMIN);
  const [sel, setSel] = React.useState(() => {
    const i = (p.keys || []).findIndex((k) => k.best);
    return i >= 0 ? i : 0;
  });
  const related = publicProducts.filter((x) => x.id !== p.id && x.category === p.category).slice(0, 3);
  const fallback = publicProducts.filter((x) => x.id !== p.id).slice(0, 3);
  const recs = (related.length ? related : fallback);
  const chosen = (p.keys || [])[sel] || { label: "Unavailable", price: p.from || 0 };
  const statusView = productStatusView(p, window.CK_STATUS_EXPLOITS || []);
  const checkoutUrl = checkoutUrlForProduct(p, chosen.id);
  const checkoutDisabled = statusView.status === "down" || !checkoutUrl;
  const checkoutLabel = statusView.status === "down" ? "Temporarily unavailable" : !checkoutUrl ? "Checkout unavailable" : "Buy now";
  const platformLabel = productPlatformLabel(p);

  const reviews = [
    { u: "voidwalker", k: "1 Month", t: "Attached first try, zero crashes in two weeks. This is the one." , r: 5 },
    { u: "kxng_milo", k: "Lifetime", t: "Was skeptical about the price but it's legit. Key was in my inbox instantly.", r: 5 },
    { u: " szn.4", k: "1 Week", t: "Support replaced my key in like 3 minutes when an update dropped. Solid.", r: 4 },
  ];

  const buyNow = () => {
    if (checkoutDisabled) return;
    window.location.href = checkoutUrl;
  };

  const openStatus = (event) => {
    event.preventDefault();
    go("status");
  };

  return (
    <div className="fade-in">
      {/* breadcrumb */}
      <div className="container" style={{ padding: "22px 28px 0" }}>
        <div className="row gap-sm mono" style={{ fontSize: 12.5, color: "var(--text-3)" }}>
          <button onClick={() => go("home")} style={{ color: "var(--text-3)" }}>Home</button>
          <Icon name="chevronR" size={12} />
          <button onClick={() => go("shop")} style={{ color: "var(--text-3)" }}>Shop</button>
          <Icon name="chevronR" size={12} />
          <span style={{ color: "var(--text-2)" }}>{p.name}</span>
        </div>
      </div>

      <div className="container ck-product-layout" style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 36, padding: "26px 28px 50px", alignItems: "start" }}>
        {/* ===== left ===== */}
        <div>
          {/* hero block */}
          <div className="card surface-grad" style={{ padding: 0, overflow: "hidden" }}>
            <div className="texture-dots ck-product-hero-media" style={{
              height: 200, position: "relative", borderBottom: "1px solid var(--border-soft)", overflow: "hidden",
              background: "radial-gradient(120% 130% at 85% -10%, var(--accent-soft) 0%, transparent 50%), oklch(0.155 0.007 274)",
              display: "flex", alignItems: "center", gap: 24, padding: "0 36px",
            }}>
              {p.imageUrl && (
                <>
                  <img src={p.imageUrl} alt={p.name} referrerPolicy="no-referrer" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                  <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, oklch(0.09 0.006 274 / 0.92) 0%, oklch(0.09 0.006 274 / 0.7) 42%, oklch(0.09 0.006 274 / 0.25) 100%)" }} />
                </>
              )}
              {!p.imageUrl && (
                <div style={{ width: 92, height: 92, borderRadius: 22, display: "grid", placeItems: "center", background: "oklch(0.12 0.006 274)", border: "1px solid var(--border)", boxShadow: "var(--sh)", position: "relative", zIndex: 1 }}>
                  <LogoMark size={48} />
                </div>
              )}
              <div style={{ position: "relative", zIndex: 1 }}>
                <span className="badge badge-accent" style={{ marginBottom: 12 }}>{p.tier}</span>
                <h1 className="display" style={{ fontSize: "var(--ck-heading-size)" }}>{p.name}</h1>
              </div>
              <div style={{ marginLeft: "auto", alignSelf: "flex-start", marginTop: 24, position: "relative", zIndex: 1 }}><Stars value={p.rating} size={15} /></div>
            </div>
            <div style={{ padding: "22px 36px 26px" }}>
              <div className="row" style={{ gap: 18, flexWrap: "wrap" }}>
                {statusView.status !== "none" && (
                  <>
                    <a href="/status" onClick={openStatus}>
                      <StatusBadge status={statusView.status} label={statusView.label} color={statusView.color} />
                    </a>
                    {p.visible === false && window.CK?.IS_ADMIN && <span className="badge">Hidden</span>}
                    <span className="faint">·</span>
                  </>
                )}
                <span className="row gap-sm faint" style={{ fontSize: 13 }}><Icon name="download" size={15} /> {p.sales.toLocaleString()} sold</span>
                <span className="faint">·</span>
                <span className="row gap-sm faint" style={{ fontSize: 13 }}><Icon name="layers" size={15} /> {platformLabel}</span>
              </div>
              <p style={{ fontSize: 16, lineHeight: 1.65, marginTop: 18, color: "var(--text-2)", maxWidth: 640 }}>{p.about}</p>
            </div>
          </div>

          {/* features */}
          <div style={{ marginTop: 22 }}>
            <div className="eyebrow" style={{ marginBottom: 14 }}>What's included</div>
            <div className="ck-product-features" style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10 }}>
              {p.features.map((f) => (
                <div key={f} className="card row gap" style={{ padding: "13px 16px" }}>
                  <span style={{ display: "grid", placeItems: "center", width: 22, height: 22, borderRadius: 7, background: "var(--accent-soft)", color: "var(--accent-hi)", flexShrink: 0 }}>
                    <Icon name="check" size={14} stroke={2.2} />
                  </span>
                  <span style={{ fontSize: 14, fontWeight: 500 }}>{f}</span>
                </div>
              ))}
            </div>
          </div>

          {/* spec table */}
          <div style={{ marginTop: 26 }}>
            <div className="eyebrow" style={{ marginBottom: 14 }}>Specifications</div>
            <div className="card" style={{ padding: "4px 20px" }}>
              {[
                ["Category", p.category],
                ["Platform", platformLabel],
                ...(statusView.status === "none" ? [] : [["Current status", statusView.label]]),
                ["Update channel", "Automatic"],
                ["Delivery", "Instant · on-screen + email"],
              ].map(([k, v], i, arr) => (
                <div key={k} className="row between" style={{ padding: "13px 0", borderBottom: i < arr.length - 1 ? "1px solid var(--border-soft)" : "none" }}>
                  <span className="faint" style={{ fontSize: 13.5 }}>{k}</span>
                  <span className="mono" style={{ fontSize: 13, color: "var(--text)" }}>{v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* reviews */}
          <div style={{ marginTop: 26 }}>
            <div className="row between" style={{ marginBottom: 14 }}>
              <div className="eyebrow">Reviews</div>
              <Stars value={p.rating} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {reviews.map((rv, i) => (
                <div key={i} className="card" style={{ padding: 18 }}>
                  <div className="row between">
                    <div className="row gap">
                      <div style={{ width: 32, height: 32, borderRadius: 999, background: "var(--surface-3)", display: "grid", placeItems: "center", fontSize: 13, fontWeight: 600, color: "var(--text-2)" }}>{rv.u[0].toUpperCase()}</div>
                      <div>
                        <div className="row gap-sm"><span className="mono" style={{ fontSize: 13, color: "var(--text)" }}>@{rv.u}</span><span className="badge" style={{ fontSize: 9.5, padding: "2px 7px" }}>{rv.k}</span></div>
                        <span className="row" style={{ gap: 1, marginTop: 3 }}>
                          {Array.from({ length: 5 }).map((_, s) => <Icon key={s} name="star" size={11} stroke={0} fill={s < rv.r ? "var(--warn)" : "var(--border-strong)"} style={{ color: s < rv.r ? "var(--warn)" : "var(--border-strong)" }} />)}
                        </span>
                      </div>
                    </div>
                    <span className="status ok" style={{ fontSize: 11.5 }}><Icon name="check" size={12} stroke={2.4} /> Verified</span>
                  </div>
                  <p className="muted" style={{ fontSize: 14, lineHeight: 1.55, marginTop: 12 }}>{rv.t}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ===== right sticky purchase ===== */}
        <aside className="ck-product-purchase" style={{ position: "sticky", top: 84 }}>
          <div className="card" style={{ padding: 22, boxShadow: "var(--sh)" }}>
            <div className="eyebrow" style={{ marginBottom: 14 }}>Choose your key</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              {(p.keys || []).map((k, i) => (
                <button key={i} onClick={() => setSel(i)} className="row between"
                  style={{
                    padding: "13px 15px", borderRadius: "var(--r-sm)", textAlign: "left", width: "100%",
                    border: `1px solid ${sel === i ? "var(--accent-line)" : "var(--border)"}`,
                    background: sel === i ? "var(--accent-soft)" : "var(--surface-2)",
                    transition: "all 0.15s var(--ease)",
                  }}>
                  <span className="row gap-sm" style={{ minWidth: 0 }}>
                    <span style={{
                      width: 16, height: 16, borderRadius: 999, flexShrink: 0,
                      border: `1px solid ${sel === i ? "var(--accent-hi)" : "var(--border-strong)"}`,
                      background: sel === i ? "var(--accent)" : "transparent", display: "grid", placeItems: "center",
                    }}>{sel === i && <span style={{ width: 6, height: 6, borderRadius: 999, background: "#fff" }} />}</span>
                    <span style={{ fontSize: 14, fontWeight: 500, whiteSpace: "nowrap" }}>{k.label}</span>
                    {k.best && <span className="badge badge-accent" style={{ fontSize: 9, padding: "2px 6px", flexShrink: 0 }}>Best value</span>}
                  </span>
                  <span className="mono" style={{ fontSize: 15, fontWeight: 600 }}>{formatPrice(k.price)}</span>
                </button>
              ))}
            </div>

            <hr className="hr" style={{ margin: "18px 0" }} />
            <div className="row between" style={{ marginBottom: 16 }}>
              <span className="faint" style={{ fontSize: 13.5 }}>Total today</span>
              <Price value={chosen.price} size={28} />
            </div>

            <button className="btn btn-accent btn-block btn-lg" onClick={buyNow} disabled={checkoutDisabled}
              style={{ opacity: checkoutDisabled ? 0.5 : 1, cursor: checkoutDisabled ? "not-allowed" : "pointer" }}>
              {checkoutDisabled ? checkoutLabel : <><Icon name="bolt" size={16} /> {checkoutLabel}</>}
            </button>

            <div style={{ display: "flex", flexDirection: "column", gap: 11, marginTop: 18 }}>
              {[["bolt", "Instant on-screen delivery"], ["refresh", "Free replacement if it goes down"], ["shield", "Secure checkout · 30+ methods"]].map(([ic, tx]) => (
                <div key={tx} className="row gap-sm" style={{ fontSize: 12.5, color: "var(--text-2)" }}>
                  <Icon name={ic} size={15} style={{ color: "var(--accent-hi)" }} /> {tx}
                </div>
              ))}
            </div>
          </div>
          <button className="btn btn-outline btn-block" style={{ marginTop: 12 }} onClick={() => go("shop")}>
            <Icon name="arrow" size={15} style={{ transform: "rotate(180deg)" }} /> Back to shop
          </button>
        </aside>
      </div>

      {/* related */}
      <div className="container" style={{ padding: "10px 28px 70px" }}>
        <div className="eyebrow" style={{ marginBottom: 18 }}>You might also like</div>
        <div className="ck-related-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
          {recs.map((rp, i) => <ProductCard key={rp.id} p={rp} index={i} onOpen={openProduct} />)}
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { ProductDetail });
