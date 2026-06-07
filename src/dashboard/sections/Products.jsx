import React from 'react';

import { normalizeProductCheckout } from "../../lib/product-model.js";

/* Convia - Admin · Products manager (v2)
   Grid list + full-page product editor.
   Editable: identity, copy, platforms/arch, status, stats, visibility,
   FEATURES (add/remove/reorder), and VARIATIONS (pricing plans:
   label, price, compare-at, badge, stock, best-value, reorder).
   Seeds from the live data store and saves to Supabase.
*/

function DashProducts() {
  const seed = () => (window.CK?.PRODUCTS || []).map(normalize);

  const [products, setProducts] = React.useState(() => seed());
  const [editingId, setEditingId] = React.useState(null);
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState("All");
  const [saveState, setSaveState] = React.useState("idle"); // idle | saving | saved | error
  const firstRun = React.useRef(true);

  React.useEffect(() => {
    window.CK.PRODUCTS = products;
  }, [products]);

  // Auto-save: debounce-persist products whenever they change. No Save button.
  React.useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    setSaveState("saving");
    const t = setTimeout(async () => {
      const res = await window.CKData.saveProducts(products);
      setSaveState(res?.error ? "error" : "saved");
      if (!res?.error) setTimeout(() => setSaveState("idle"), 1500);
    }, 800);
    return () => clearTimeout(t);
  }, [products]);

  const cats = ["All", ...Array.from(new Set(products.map((p) => p.category)))];
  const shown = products.filter((p) =>
    (filter === "All" || p.category === filter) &&
    p.name.toLowerCase().includes(query.toLowerCase())
  );

  const update = (next) => setProducts((ps) => ps.map((p) => (p.id === next.id ? next : p)));
  const remove = (id) => { if (confirm("Delete this product permanently?")) { setProducts((ps) => ps.filter((p) => p.id !== id)); setEditingId(null); } };
  const addNew = () => {
    const id = "new-" + Date.now();
    const fresh = normalize({
      id, name: "New Product", tier: "EXECUTOR", category: "Executors",
      platform: ["Windows"], status: "none", statusLabel: "",
      rating: 5.0, sales: 0, tagline: "Short one-line description…",
      about: "Full product description goes here.",
      features: ["Feature one", "Feature two"],
      keys: [{ id: newVariationId(), label: "1 Month", price: 9.99, best: true, checkoutUrl: "" }],
    });
    setProducts((ps) => [fresh, ...ps]);
    setEditingId(id);
  };
  const resetAll = () => { if (confirm("Reset ALL products back to catalog defaults?")) { setProducts(seed()); setEditingId(null); } };

  const editing = products.find((p) => p.id === editingId);

  return (
    <div className="prd">
      <ProductStyles />
      {editing ? (
        <ProductEditor
          key={editing.id}
          product={editing}
          saveState={saveState}
          onChange={update}
          onDelete={() => remove(editing.id)}
          onClose={() => setEditingId(null)}
        />
      ) : (
        <>
          {/* toolbar */}
          <div className="prd-bar">
            <div className="prd-filters">
              {cats.map((c) => (
                <button key={c} className={`prd-chip ${filter === c ? "active" : ""}`} onClick={() => setFilter(c)}>{c}</button>
              ))}
            </div>
            <div style={{ marginLeft: "auto", display: "flex", gap: 10, flexWrap: "wrap" }}>
              <div className="prd-search"><Icon name="search" size={14} /><input placeholder="Search products…" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
              <span style={{ display: "flex", alignItems: "center" }}><SaveIndicator state={saveState} /></span>
              <button className="dsh-btn dsh-btn-ghost dsh-btn-sm" onClick={resetAll}><Icon name="refresh" size={14} /> Reset</button>
              <button className="dsh-btn dsh-btn-accent dsh-btn-sm" onClick={addNew}><Icon name="plus" size={15} /> Add product</button>
            </div>
          </div>

          {/* grid */}
          <div className="prd-grid">
            {shown.map((p) => {
              const prices = p.keys.map((k) => k.price);
              const lo = prices.length ? Math.min(...prices) : 0;
              const hi = prices.length ? Math.max(...prices) : 0;
              return (
                <div key={p.id} className={`prd-card ${p.visible ? "" : "hidden-prod"}`} onClick={() => setEditingId(p.id)}>
                  <div className="prd-card-top">
                    <div className="row gap" style={{ gap: 12 }}>
                      <div className="prd-ic"><Icon name="key" size={18} /></div>
                      <div>
                        <div className="prd-name">{p.name}</div>
                        <div className="prd-tier">{p.tier}</div>
                      </div>
                    </div>
                    {p.status !== "none" && <StatusBadge status={p.status} label={p.statusLabel} color={p.metadata?.statusColor} />}
                  </div>
                  <div className="prd-tag">{p.tagline}</div>
                  <div className="prd-varbar">
                    <span className="prd-varcount"><Icon name="layers" size={12} /> {p.keys.length} variation{p.keys.length !== 1 ? "s" : ""}</span>
                    {!p.visible && <span className="prd-hidden-tag">Hidden</span>}
                  </div>
                  <div className="prd-meta">
                    <span><Icon name="star" size={11} style={{ verticalAlign: "-1px", color: "var(--warn)" }} /> {Number(p.rating).toFixed(1)}</span>
                    <span>{Number(p.sales).toLocaleString()} sold</span>
                    <span>{p.category}</span>
                  </div>
                  <div className="prd-foot">
                    <span className="prd-price">${lo.toFixed(2)}{hi !== lo && <span className="prd-price-hi"> – ${hi.toFixed(2)}</span>}</span>
                    <div className="prd-actions" onClick={(e) => e.stopPropagation()}>
                      <button className="prd-action" title={p.visible ? "Hide product" : "Show product"} onClick={() => update({ ...p, visible: !p.visible })}><Icon name={p.visible ? "check" : "minus"} size={14} />{p.visible ? "Live" : "Hidden"}</button>
                    </div>
                  </div>
                </div>
              );
            })}
            <button className="prd-addcard" onClick={addNew}>
              <Icon name="plus" size={22} />
              <span>Add product</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- normalize a product into the editor shape ---------- */
function normalize(p) {
  const product = normalizeProductCheckout(p);
  return {
    id: product.id,
    name: product.name ?? "Untitled",
    tier: product.tier ?? "EXECUTOR",
    category: product.category ?? "Executors",
    platform: Array.isArray(product.platform) ? product.platform : (product.platform ? String(product.platform).split(",").map((s) => s.trim()) : ["Windows"]),
    status: product.status ?? "none",
    statusLabel: product.statusLabel ?? "",
    rating: product.rating ?? 5.0,
    sales: product.sales ?? 0,
    tagline: product.tagline ?? "",
    about: product.about ?? "",
    imageUrl: product.imageUrl ?? "",
    metadata: product.metadata || {},
    features: Array.isArray(product.features) ? product.features : [],
    keys: (Array.isArray(product.keys) ? product.keys : []).map((k) => ({
      id: k.id,
      label: k.label ?? "Plan",
      price: k.price ?? 0,
      compareAt: k.compareAt ?? null,
      badge: k.badge ?? "",
      stock: k.stock ?? "in",      // 'in' | 'low' | 'out'
      best: !!k.best,
      checkoutUrl: k.checkoutUrl ?? k.metadata?.checkoutUrl ?? "",
      metadata: k.metadata || {},
    })),
    visible: p.visible !== false,
  };
}

function newVariationId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (Number(c) ^ Math.random() * 16 >> Number(c) / 4).toString(16)
  );
}

const PLATFORMS = ["Windows", "macOS", "Android", "iOS"];
const CATS = ["Executors", "Key Systems", "Subscriptions", "Bundles"];
const STATUS_PRESETS = [
  { s: "ok", l: "Updated" },
  { s: "warn", l: "Not updated" },
  { s: "down", l: "Detected" },
  { s: "custom", l: "Custom" },
  { s: "linked", l: "Linked" },
  { s: "none", l: "No status" },
];

/* =========================================================
   FULL-PAGE PRODUCT EDITOR
   ========================================================= */
function ProductEditor({ product, saveState, onChange, onDelete, onClose }) {
  const [p, setP] = React.useState(product);
  const [uploading, setUploading] = React.useState(false);

  // push edits upward (debounced-ish: every change)
  const set = (key, val) => { const next = { ...p, [key]: val }; setP(next); onChange(next); };
  const setMetadata = (key, val) => set("metadata", { ...(p.metadata || {}), [key]: val });
  const pickStatus = (value) => {
    const preset = STATUS_PRESETS.find((option) => option.s === value) || STATUS_PRESETS[STATUS_PRESETS.length - 1];
    const next = { ...p, status: preset.s, statusLabel: preset.s === "none" ? "" : preset.l };
    setP(next);
    onChange(next);
  };

  const onPickImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file
    if (!file) return;
    setUploading(true);
    const { url, error } = await window.CKData.uploadProductImage(file);
    setUploading(false);
    if (error) { alert(error.message || "Image upload failed."); return; }
    if (url) set("imageUrl", url);
  };
  const togglePlatform = (plat) => set("platform", p.platform.includes(plat) ? p.platform.filter((x) => x !== plat) : [...p.platform, plat]);

  /* --- features --- */
  const setFeature = (i, val) => set("features", p.features.map((f, idx) => (idx === i ? val : f)));
  const addFeature = () => set("features", [...p.features, "New feature"]);
  const removeFeature = (i) => set("features", p.features.filter((_, idx) => idx !== i));
  const moveFeature = (i, dir) => {
    const arr = [...p.features]; const j = i + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]]; set("features", arr);
  };

  /* --- variations --- */
  const setVar = (i, key, val) => set("keys", p.keys.map((k, idx) => (idx === i ? { ...k, [key]: val } : k)));
  const addVar = () => set("keys", [...p.keys, { id: newVariationId(), label: "New plan", price: 9.99, compareAt: null, badge: "", stock: "in", best: false, checkoutUrl: "" }]);
  const removeVar = (i) => set("keys", p.keys.filter((_, idx) => idx !== i));
  const dupVar = (i) => { const arr = [...p.keys]; arr.splice(i + 1, 0, { ...arr[i], id: newVariationId(), best: false }); set("keys", arr); };
  const moveVar = (i, dir) => {
    const arr = [...p.keys]; const j = i + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]]; set("keys", arr);
  };
  const setBest = (i) => set("keys", p.keys.map((k, idx) => ({ ...k, best: idx === i ? !k.best : false })));

  const lo = p.keys.length ? Math.min(...p.keys.map((k) => k.price)) : 0;

  return (
    <div className="pe">
      {/* sticky header */}
      <div className="pe-head">
        <button className="prd-mini" onClick={onClose} title="Back to products"><Icon name="arrow" size={16} style={{ transform: "rotate(180deg)" }} /></button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="pe-head-name">{p.name || "Untitled product"}</div>
          <div className="pe-head-sub">{p.category} · {p.keys.length} variations · from ${lo.toFixed(2)}</div>
        </div>
        <span style={{ marginRight: 4, display: "flex", alignItems: "center" }}><SaveIndicator state={saveState} /></span>
        <button className="dsh-btn dsh-btn-danger dsh-btn-sm" onClick={onDelete}><Icon name="minus" size={14} /> Delete</button>
        <button className="dsh-btn dsh-btn-accent dsh-btn-sm" onClick={onClose}><Icon name="check" size={15} /> Done</button>
      </div>

      <div className="pe-grid">
        {/* LEFT column */}
        <div className="pe-col">
          {/* identity */}
          <div className="pe-sec">
            <div className="pe-sec-h"><span className="pe-sec-ic"><Icon name="key" size={16} /></span><div><div className="pe-sec-t">Identity</div><div className="pe-sec-s">Name, tier and category</div></div></div>
            <div className="dsh-field">
              <label className="dsh-label">Product name</label>
              <input className="dsh-input" value={p.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div className="prd-row2">
              <div className="dsh-field"><label className="dsh-label">Tier label</label><input className="dsh-input" value={p.tier} onChange={(e) => set("tier", e.target.value.toUpperCase())} /></div>
              <div className="dsh-field"><label className="dsh-label">Category</label>
                <input className="dsh-input" list="ck-product-categories" value={p.category} onChange={(e) => set("category", e.target.value)} />
                <datalist id="ck-product-categories">{CATS.map((c) => <option key={c} value={c} />)}</datalist>
              </div>
            </div>
            <div className="dsh-field" style={{ marginBottom: 0 }}>
              <label className="dsh-label">Product image</label>
              <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                <div style={{ width: 92, height: 92, borderRadius: "var(--r-sm)", overflow: "hidden", flexShrink: 0, border: "1px solid var(--border)", background: "var(--surface-2)", display: "grid", placeItems: "center", color: "var(--text-4)" }}>
                  {p.imageUrl ? <img src={p.imageUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Icon name="grid" size={22} />}
                </div>
                <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <label className="dsh-btn dsh-btn-ghost dsh-btn-sm" style={{ cursor: uploading ? "default" : "pointer" }}>
                      <Icon name="download" size={14} style={{ transform: "rotate(180deg)" }} /> {uploading ? "Uploading…" : "Upload image"}
                      <input type="file" accept="image/*" hidden onChange={onPickImage} disabled={uploading} />
                    </label>
                    {p.imageUrl && <button className="dsh-btn dsh-btn-danger dsh-btn-sm" onClick={() => set("imageUrl", "")}><Icon name="minus" size={14} /> Remove</button>}
                  </div>
                  <input className="dsh-input" placeholder="…or paste an image URL" value={p.imageUrl || ""} onChange={(e) => set("imageUrl", e.target.value)} />
                </div>
              </div>
            </div>
          </div>

          {/* copy */}
          <div className="pe-sec">
            <div className="pe-sec-h"><span className="pe-sec-ic"><Icon name="filter" size={16} /></span><div><div className="pe-sec-t">Description</div><div className="pe-sec-s">Public-facing copy</div></div></div>
            <div className="dsh-field"><label className="dsh-label">Tagline (one line)</label><input className="dsh-input" value={p.tagline} onChange={(e) => set("tagline", e.target.value)} /><div className="pe-help">Shown on product cards / shop</div></div>
            <div className="dsh-field"><label className="dsh-label">About (full description)</label><textarea className="dsh-textarea" style={{ minHeight: 110 }} value={p.about} onChange={(e) => set("about", e.target.value)} /><div className="pe-help">Shown on the product detail page.</div></div>
          </div>

          {/* features */}
          <div className="pe-sec">
            <div className="pe-sec-h">
              <span className="pe-sec-ic"><Icon name="check" size={16} /></span>
              <div style={{ flex: 1 }}><div className="pe-sec-t">Features</div><div className="pe-sec-s">Bullet points shown on the product page</div></div>
              <button className="dsh-btn dsh-btn-ghost dsh-btn-sm" onClick={addFeature}><Icon name="plus" size={14} /> Add</button>
            </div>
            <div className="pe-featlist">
              {p.features.map((f, i) => (
                <div key={i} className="pe-feat">
                  <span className="pe-feat-dot" />
                  <input className="pe-feat-input" value={f} onChange={(e) => setFeature(i, e.target.value)} placeholder="Feature text" />
                  <div className="pe-feat-actions">
                    <button className="pe-icmini" onClick={() => moveFeature(i, -1)} disabled={i === 0} title="Up"><Icon name="arrow" size={13} style={{ transform: "rotate(-90deg)" }} /></button>
                    <button className="pe-icmini" onClick={() => moveFeature(i, 1)} disabled={i === p.features.length - 1} title="Down"><Icon name="arrow" size={13} style={{ transform: "rotate(90deg)" }} /></button>
                    <button className="pe-icmini danger" onClick={() => removeFeature(i)} title="Remove"><Icon name="minus" size={14} /></button>
                  </div>
                </div>
              ))}
              {p.features.length === 0 && <div className="pe-empty">No features yet - add a few selling points.</div>}
            </div>
          </div>
        </div>

        {/* RIGHT column */}
        <div className="pe-col">
          {/* VARIATIONS - the star of the show */}
          <div className="pe-sec pe-sec-accent">
            <div className="pe-sec-h">
              <span className="pe-sec-ic accent"><Icon name="layers" size={16} /></span>
              <div style={{ flex: 1 }}><div className="pe-sec-t">Variations &amp; pricing</div><div className="pe-sec-s">Plans buyers can choose at checkout</div></div>
              <button className="dsh-btn dsh-btn-accent dsh-btn-sm" onClick={addVar}><Icon name="plus" size={14} /> Add variation</button>
            </div>

            <div className="pe-vars">
              {p.keys.map((k, i) => (
                <div key={i} className={`pe-var ${k.best ? "best" : ""}`}>
                  <div className="pe-var-grab">
                    <button className="pe-icmini" onClick={() => moveVar(i, -1)} disabled={i === 0} title="Move up"><Icon name="arrow" size={13} style={{ transform: "rotate(-90deg)" }} /></button>
                    <span className="pe-var-num">{i + 1}</span>
                    <button className="pe-icmini" onClick={() => moveVar(i, 1)} disabled={i === p.keys.length - 1} title="Move down"><Icon name="arrow" size={13} style={{ transform: "rotate(90deg)" }} /></button>
                  </div>

                  <div className="pe-var-body">
                    <div className="pe-var-row1">
                      <div className="pe-var-field grow">
                        <label>Plan name</label>
                        <input className="dsh-input" value={k.label} onChange={(e) => setVar(i, "label", e.target.value)} placeholder="e.g. 1 Month" />
                      </div>
                      <div className="pe-var-field">
                        <label>Price ($)</label>
                        <input className="dsh-input mono" type="number" step="0.01" min="0" value={k.price} onChange={(e) => setVar(i, "price", parseFloat(e.target.value) || 0)} />
                      </div>
                      <div className="pe-var-field">
                        <label>Compare-at</label>
                        <input className="dsh-input mono" type="number" step="0.01" min="0" value={k.compareAt ?? ""} placeholder="-" onChange={(e) => setVar(i, "compareAt", e.target.value === "" ? null : parseFloat(e.target.value))} />
                      </div>
                    </div>

                    <div className="pe-var-row2">
                      <div className="pe-var-field grow">
                        <label>Badge (optional)</label>
                        <input className="dsh-input" value={k.badge} onChange={(e) => setVar(i, "badge", e.target.value)} placeholder="e.g. Most popular" />
                      </div>
                      <div className="pe-var-field">
                        <label>Stock</label>
                        <select className="dsh-select" value={k.stock} onChange={(e) => setVar(i, "stock", e.target.value)}>
                          <option value="in">In stock</option>
                          <option value="low">Low stock</option>
                          <option value="out">Out of stock</option>
                        </select>
                      </div>
                    </div>

                    <div className="pe-var-field full">
                      <label>Checkout URL</label>
                      <input className="dsh-input mono" value={k.checkoutUrl || ""} onChange={(e) => setVar(i, "checkoutUrl", e.target.value)} placeholder="https://checkout.example/plan" />
                    </div>

                    <div className="pe-var-foot">
                      <button className={`pe-best ${k.best ? "on" : ""}`} onClick={() => setBest(i)}>
                        <Icon name="star" size={13} /> {k.best ? "Best value" : "Mark best value"}
                      </button>
                      {k.compareAt && k.compareAt > k.price && (
                        <span className="pe-save-tag">Save ${(k.compareAt - k.price).toFixed(2)}</span>
                      )}
                      <span className={`pe-stockdot ${k.stock}`} title={k.stock}>
                        <span className="dot" />{k.stock === "in" ? "In stock" : k.stock === "low" ? "Low" : "Out"}
                      </span>
                      <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
                        <button className="pe-icmini" onClick={() => dupVar(i)} title="Duplicate"><Icon name="copy" size={13} /></button>
                        <button className="pe-icmini danger" onClick={() => removeVar(i)} title="Remove" disabled={p.keys.length <= 1}><Icon name="minus" size={14} /></button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {p.keys.length === 0 && <div className="pe-empty">No variations - add at least one plan.</div>}
            </div>

            <button className="pe-addvar" onClick={addVar}><Icon name="plus" size={16} /> Add another variation</button>
          </div>

          {/* availability */}
          <div className="pe-sec">
            <div className="pe-sec-h"><span className="pe-sec-ic"><Icon name="grid" size={16} /></span><div><div className="pe-sec-t">Platforms</div><div className="pe-sec-s">Where this product runs</div></div></div>
            <div className="dsh-field">
              <label className="dsh-label">Platforms</label>
              <div className="pe-platrow">
                {PLATFORMS.map((plat) => (
                  <button key={plat} className={`pe-plat ${p.platform.includes(plat) ? "on" : ""}`} onClick={() => togglePlatform(plat)}>
                    {p.platform.includes(plat) && <Icon name="check" size={13} />}{plat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* status + stats */}
          <div className="pe-sec">
            <div className="pe-sec-h"><span className="pe-sec-ic"><Icon name="bolt" size={16} /></span><div><div className="pe-sec-t">Status &amp; stats</div><div className="pe-sec-s">Live badge and social proof</div></div></div>
            <div className="dsh-field">
              <label className="dsh-label">Status</label>
              <div className={`prd-statusselect sel-${p.status}`}>
                <select value={p.status} onChange={(e) => pickStatus(e.target.value)} aria-label="Product status">
                  {STATUS_PRESETS.map((o) => (
                    <option key={`${o.s}-${o.l}`} value={o.s}>{o.l}</option>
                  ))}
                </select>
                <Icon className="prd-statuschev" name="chevron" size={14} />
              </div>
            </div>
            <div className="prd-row2">
              <div className="dsh-field"><label className="dsh-label">Status text</label><input className="dsh-input" value={p.statusLabel} onChange={(e) => set("statusLabel", e.target.value)} /></div>
              <div className="dsh-field"><label className="dsh-label">Rating (0–5)</label><input className="dsh-input mono" type="number" step="0.1" max="5" min="0" value={p.rating} onChange={(e) => set("rating", parseFloat(e.target.value) || 0)} /></div>
            </div>
            {p.status === "custom" && <div className="dsh-field"><label className="dsh-label">Custom color</label><input className="dsh-input mono" type="color" value={p.metadata?.statusColor || "#38bdf8"} onChange={(e) => setMetadata("statusColor", e.target.value)} /></div>}
            {p.status === "linked" && <div className="dsh-field"><label className="dsh-label">/status exploit link</label><input className="dsh-input" placeholder="Exploit title or uid" value={p.metadata?.statusLink || ""} onChange={(e) => setMetadata("statusLink", e.target.value)} /></div>}
            <div className="dsh-field"><label className="dsh-label">Units sold</label><input className="dsh-input mono" type="number" value={p.sales} onChange={(e) => set("sales", parseInt(e.target.value) || 0)} /></div>
            <div className="prd-vis" style={{ marginTop: 4 }}>
              <div><div style={{ fontSize: 13.5, fontWeight: 500 }}>Visible on site</div><div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 2 }}>Show in the public shop</div></div>
              <div className={`dsh-toggle ${p.visible ? "on" : ""}`} onClick={() => set("visible", !p.visible)} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   STYLES
   ========================================================= */
function ProductStyles() {
  return (
    <style>{`
      .prd-bar { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; }
      .prd-filters { display: flex; gap: 6px; flex-wrap: wrap; }
      .prd-chip { font-size: 12.5px; font-weight: 500; padding: 7px 13px; border-radius: var(--r-pill); border: 1px solid var(--border-soft); background: var(--surface); color: var(--text-3); transition: all 0.15s var(--ease); }
      .prd-chip:hover { color: var(--text); border-color: var(--border); }
      .prd-chip.active { background: var(--accent-soft); border-color: var(--accent-line); color: var(--accent-hi); }
      .prd-search { display: flex; align-items: center; gap: 8px; height: 38px; padding: 0 13px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-sm); color: var(--text-3); min-width: 200px; }
      .prd-search input { background: none; border: none; outline: none; color: var(--text); font-size: 13px; width: 100%; }

      .prd-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 16px; }
      .prd-card { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); padding: 18px; transition: all 0.18s var(--ease); display: flex; flex-direction: column; gap: 12px; cursor: pointer; }
      .prd-card:hover { border-color: var(--border); transform: translateY(-2px); box-shadow: var(--sh); }
      .prd-card.hidden-prod { opacity: 0.5; }
      .prd-card-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
      .prd-ic { width: 42px; height: 42px; border-radius: 12px; display: grid; place-items: center; background: var(--surface-2); border: 1px solid var(--border); flex-shrink: 0; }
      .prd-name { font-weight: 600; font-size: 16px; letter-spacing: -0.02em; }
      .prd-tier { font-family: var(--mono); font-size: 10px; letter-spacing: 0.1em; color: var(--text-4); margin-top: 3px; text-transform: uppercase; }
      .prd-tag { font-size: 12.5px; color: var(--text-3); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; min-height: 37px; }
      .prd-varbar { display: flex; align-items: center; gap: 8px; }
      .prd-varcount { display: inline-flex; align-items: center; gap: 5px; font-family: var(--mono); font-size: 11px; color: var(--text-2); padding: 4px 9px; border-radius: var(--r-pill); background: var(--surface-2); border: 1px solid var(--border-soft); }
      .prd-hidden-tag { font-size: 10.5px; font-weight: 600; color: var(--text-4); text-transform: uppercase; letter-spacing: 0.06em; }
      .prd-meta { display: flex; align-items: center; gap: 14px; font-family: var(--mono); font-size: 11.5px; color: var(--text-3); }
      .prd-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-top: 13px; border-top: 1px solid var(--border-soft); }
      .prd-price { font-family: var(--mono); font-size: 18px; font-weight: 600; }
      .prd-price-hi { color: var(--text-3); font-weight: 500; font-size: 14px; }
      .prd-actions { display: flex; gap: 7px; align-items: center; flex-wrap: wrap; justify-content: flex-end; }
      .prd-mini { width: 34px; height: 34px; display: grid; place-items: center; border-radius: var(--r-sm); border: 1px solid var(--border); background: var(--surface-2); color: var(--text-2); transition: all 0.15s var(--ease); }
      .prd-mini:hover { background: var(--surface-3); color: var(--text); border-color: var(--border-strong); }
      .prd-action { height: 34px; display: inline-flex; align-items: center; gap: 6px; padding: 0 10px; border-radius: var(--r-sm); border: 1px solid var(--border); background: var(--surface-2); color: var(--text-2); font-size: 11.5px; font-weight: 600; transition: all 0.15s var(--ease); }
      .prd-action:hover { background: var(--surface-3); color: var(--text); border-color: var(--border-strong); }
      .prd-addcard { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; min-height: 180px; border-radius: var(--r-lg); border: 1.5px dashed var(--border); background: transparent; color: var(--text-3); font-size: 13.5px; font-weight: 500; transition: all 0.16s var(--ease); }
      .prd-addcard:hover { border-color: var(--accent-line); color: var(--accent-hi); background: var(--accent-soft); }

      .prd-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
      .prd-statusselect { position: relative; height: 46px; display: flex; align-items: center; gap: 10px; padding: 0 40px 0 14px; border-radius: var(--r-sm); border: 1px solid var(--border); background: linear-gradient(180deg, var(--surface-2), var(--surface)); color: var(--text); box-shadow: 0 1px 0 oklch(1 0 0 / 0.035) inset; transition: border-color 0.15s var(--ease), box-shadow 0.15s var(--ease), background 0.15s var(--ease); }
      .prd-statusselect:hover { border-color: var(--border-strong); background: linear-gradient(180deg, var(--surface-3), var(--surface-2)); }
      .prd-statusselect:focus-within { border-color: var(--accent-line); box-shadow: 0 0 0 3px var(--accent-soft), 0 1px 0 oklch(1 0 0 / 0.04) inset; }
      .prd-statusselect::before { content: ""; width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; background: var(--text-4); box-shadow: 0 0 0 4px oklch(1 0 0 / 0.035); }
      .prd-statusselect.sel-ok::before { background: var(--ok); box-shadow: 0 0 0 4px var(--ok-bg); }
      .prd-statusselect.sel-warn::before { background: var(--warn); box-shadow: 0 0 0 4px var(--warn-bg); }
      .prd-statusselect.sel-down::before { background: var(--down); box-shadow: 0 0 0 4px var(--down-bg); }
      .prd-statusselect.sel-custom::before, .prd-statusselect.sel-linked::before { background: var(--accent-hi); box-shadow: 0 0 0 4px var(--accent-soft); }
      .prd-statusselect select { appearance: none; width: 100%; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--text); font-size: 13.5px; font-weight: 650; cursor: pointer; }
      .prd-statusselect select option { color: #111318; }
      .prd-statuschev { position: absolute; right: 13px; color: var(--text-3); pointer-events: none; }
      .prd-vis { display: flex; align-items: center; justify-content: space-between; padding: 13px 15px; background: var(--surface-2); border: 1px solid var(--border-soft); border-radius: var(--r-sm); }

      /* ---------- editor ---------- */
      .pe { animation: fadeIn 0.22s var(--ease); }
      .pe-head { position: sticky; top: 70px; z-index: 15; display: flex; align-items: center; gap: 12px; padding: 14px 16px; margin-bottom: 8px; background: oklch(0.135 0.006 274 / 0.9); backdrop-filter: blur(12px); border: 1px solid var(--border-soft); border-radius: var(--r-lg); }
      .pe-head-name { font-size: 18px; font-weight: 700; letter-spacing: -0.025em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .pe-head-sub { font-family: var(--mono); font-size: 11.5px; color: var(--text-3); margin-top: 2px; }
      .pe-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; align-items: start; padding-top: 12px; }
      .pe-col { display: flex; flex-direction: column; gap: 18px; min-width: 0; }

      .pe-sec { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); padding: 20px; }
      .pe-sec-accent { border-color: var(--accent-line); box-shadow: 0 0 0 1px var(--accent-line), 0 10px 30px -16px var(--accent-glow); }
      .pe-sec-h { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
      .pe-sec-ic { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: var(--surface-2); border: 1px solid var(--border-soft); color: var(--text-2); flex-shrink: 0; }
      .pe-sec-ic.accent { background: var(--accent-soft); border-color: var(--accent-line); color: var(--accent-hi); }
      .pe-sec-t { font-size: 14.5px; font-weight: 600; }
      .pe-sec-s { font-size: 12px; color: var(--text-3); margin-top: 1px; }
      .pe-help { font-size: 11.5px; color: var(--text-4); margin-top: 6px; }

      /* features */
      .pe-featlist { display: flex; flex-direction: column; gap: 8px; }
      .pe-feat { display: flex; align-items: center; gap: 10px; }
      .pe-feat-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); flex-shrink: 0; }
      .pe-feat-input { flex: 1; min-width: 0; padding: 9px 12px; background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--r-sm); color: var(--text); font-family: inherit; font-size: 13px; transition: all 0.15s var(--ease); }
      .pe-feat-input:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
      .pe-feat-actions { display: flex; gap: 4px; }
      .pe-icmini { width: 28px; height: 28px; display: grid; place-items: center; border-radius: 7px; border: 1px solid var(--border-soft); background: var(--surface-2); color: var(--text-3); transition: all 0.14s var(--ease); }
      .pe-icmini:hover:not(:disabled) { background: var(--surface-3); color: var(--text); }
      .pe-icmini.danger:hover:not(:disabled) { background: var(--down-bg); color: var(--down); border-color: var(--down); }
      .pe-icmini:disabled { opacity: 0.3; cursor: not-allowed; }
      .pe-empty { font-size: 12.5px; color: var(--text-4); text-align: center; padding: 16px; border: 1px dashed var(--border); border-radius: var(--r-sm); }

      /* variations */
      .pe-vars { display: flex; flex-direction: column; gap: 12px; }
      .pe-var { display: flex; gap: 0; border: 1px solid var(--border); border-radius: var(--r); overflow: hidden; background: var(--surface-2); transition: all 0.16s var(--ease); }
      .pe-var.best { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent), 0 8px 24px -14px var(--accent-glow); }
      .pe-var-grab { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; width: 40px; flex-shrink: 0; background: var(--bg); border-right: 1px solid var(--border-soft); padding: 8px 0; }
      .pe-var-num { font-family: var(--mono); font-size: 12px; font-weight: 600; color: var(--text-3); }
      .pe-var.best .pe-var-num { color: var(--accent-hi); }
      .pe-var-body { flex: 1; min-width: 0; padding: 14px; display: flex; flex-direction: column; gap: 11px; }
      .pe-var-row1, .pe-var-row2 { display: flex; gap: 10px; }
      .pe-var-field { display: flex; flex-direction: column; gap: 5px; width: 90px; flex-shrink: 0; }
      .pe-var-field.grow { flex: 1; width: auto; min-width: 0; }
      .pe-var-field.full { width: 100%; flex: 1 1 100%; }
      .pe-var-field label { font-size: 10.5px; font-weight: 500; color: var(--text-3); text-transform: uppercase; letter-spacing: 0.05em; }
      .pe-var-field .dsh-input, .pe-var-field .dsh-select { padding: 8px 10px; font-size: 13px; }
      .pe-var-foot { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding-top: 3px; }
      .pe-best { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; padding: 6px 11px; border-radius: var(--r-pill); border: 1px solid var(--border); background: var(--surface); color: var(--text-3); transition: all 0.15s var(--ease); }
      .pe-best:hover { color: var(--text); border-color: var(--border-strong); }
      .pe-best.on { background: var(--accent-soft); border-color: var(--accent-line); color: var(--accent-hi); }
      .pe-best.on svg { color: var(--warn); }
      .pe-save-tag { font-family: var(--mono); font-size: 11px; font-weight: 600; color: var(--ok); background: var(--ok-bg); padding: 4px 9px; border-radius: var(--r-xs); }
      .pe-stockdot { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-family: var(--mono); color: var(--text-3); }
      .pe-stockdot .dot { width: 7px; height: 7px; border-radius: 50%; }
      .pe-stockdot.in .dot { background: var(--ok); } .pe-stockdot.in { color: var(--ok); }
      .pe-stockdot.low .dot { background: var(--warn); } .pe-stockdot.low { color: var(--warn); }
      .pe-stockdot.out .dot { background: var(--down); } .pe-stockdot.out { color: var(--down); }
      .pe-addvar { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; margin-top: 12px; padding: 12px; border-radius: var(--r-sm); border: 1.5px dashed var(--border); background: transparent; color: var(--text-3); font-size: 13px; font-weight: 500; transition: all 0.16s var(--ease); }
      .pe-addvar:hover { border-color: var(--accent-line); color: var(--accent-hi); background: var(--accent-soft); }

      /* platforms */
      .pe-platrow { display: flex; gap: 8px; flex-wrap: wrap; }
      .pe-plat { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 500; padding: 8px 14px; border-radius: var(--r-pill); border: 1px solid var(--border); background: var(--surface-2); color: var(--text-3); transition: all 0.15s var(--ease); }
      .pe-plat:hover { color: var(--text); border-color: var(--border-strong); }
      .pe-plat.on { background: var(--accent-soft); border-color: var(--accent-line); color: var(--accent-hi); }

      @media (max-width: 1080px) {
        .pe-grid { grid-template-columns: 1fr; }
      }
      @media (max-width: 760px) {
        .pe-head { position: static; }
        .pe-var-row1, .pe-var-row2 { flex-wrap: wrap; }
        .pe-var-field { width: calc(50% - 5px); }
      }
    `}</style>
  );
}

Object.assign(window, { DashProducts });
