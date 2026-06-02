import React from 'react';
import {
  countExploitStatuses,
  detectionState,
  exploitSortRank,
  matchesExploitFilters,
  updateState,
} from "../lib/status-model.js";

/* CheapKeyz - Status Page
 *
 * Live Roblox + exploit status, sourced ONLY from WhatExploitsAreOnline (WEAO)
 * via our server-side proxy at /api/status. No product-related status here.
 *   - Big "current Roblox version" section (Windows / Mac / Android / iOS)
 *   - Exploit statuses (Working / Updating / Detected) with links
 * Docs: https://docs.weao.xyz/
 */

const DETECTION_META = {
  undetected: { cls: "ok", label: "Undetected" },
  detected: { cls: "down", label: "Detected" },
};

const UPDATE_META = {
  working: { cls: "ok", label: "Working" },
  not_updated: { cls: "warn", label: "Not updated" },
};

/* exploit → traffic-light status */
function platformLabel(e) {
  const t = (e.extype || e.type || "").toLowerCase();
  const kind = t.includes("external") ? "External" : t.includes("executor") ? "Executor" : "Tool";
  return `${e.platform || "Windows"} ${kind}`;
}

function shortHash(v) {
  if (!v) return "—";
  const s = String(v).replace(/^version-/, "");
  return s.length > 14 ? `${s.slice(0, 14)}…` : s;
}

function timeAgo(iso) {
  if (!iso) return "";
  const ms = Date.now() - new Date(iso).getTime();
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.round(m / 60)}h ago`;
}

/* ---- big current-Roblox-version panel ---- */
function VersionPanel({ versions }) {
  const cur = versions?.current || {};
  const future = versions?.future || {};
  const past = versions?.past || {};
  const headlineSemver = cur.WindowsResponse?.version || cur.Windows ? (cur.WindowsResponse?.version || shortHash(cur.Windows)) : "—";

  const rows = [
    { key: "Windows", icon: "grid",   hash: cur.Windows,  date: cur.WindowsDate,  next: future.Windows, prev: past.Windows },
    { key: "Mac",     icon: "layers", hash: cur.Mac,      date: cur.MacDate,      next: future.Mac,     prev: past.Mac },
    { key: "Android", icon: "bolt",   hash: cur.Android,  date: cur.AndroidDate },
    { key: "iOS",     icon: "sparkle",hash: cur.iOS,      date: cur.iOSDate },
  ];

  return (
    <div className="card surface-grad" style={{ padding: 0, overflow: "hidden", boxShadow: "var(--sh-lg)", borderColor: "var(--border)" }}>
      <div style={{ padding: "26px 28px", borderBottom: "1px solid var(--border-soft)" }}>
        <div className="row gap-sm" style={{ marginBottom: 10 }}>
          <span className="eyebrow">Current Roblox version</span>
          <span className="status ok" style={{ fontSize: 12 }}><span className="dot" /> Live</span>
        </div>
        <div className="mono" style={{ fontSize: "clamp(26px, 4vw, 40px)", fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.05 }}>
          {headlineSemver}
        </div>
        <div className="mono faint" style={{ fontSize: 12, marginTop: 8, wordBreak: "break-all" }}>
          {cur.Windows || "unknown"} {cur.WindowsDate ? `· ${cur.WindowsDate}` : ""}
        </div>
      </div>

      <div className="st-version-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }}>
        {rows.map((r, i) => (
          <div className="st-version-row" key={r.key} style={{ padding: "16px 20px", borderBottom: i < 2 ? "1px solid var(--border-soft)" : "none", borderRight: i % 2 === 0 ? "1px solid var(--border-soft)" : "none" }}>
            <div className="row gap-sm" style={{ marginBottom: 8 }}>
              <span style={{ width: 28, height: 28, borderRadius: 8, display: "grid", placeItems: "center", background: "var(--surface-2)", border: "1px solid var(--border-soft)", color: "var(--accent-hi)" }}>
                <Icon name={r.icon} size={15} />
              </span>
              <span style={{ fontWeight: 600, fontSize: 14 }}>{r.key}</span>
            </div>
            <div className="mono" style={{ fontSize: 12.5, color: "var(--text-2)", wordBreak: "break-all" }}>{shortHash(r.hash)}</div>
            <div className="faint" style={{ fontSize: 11, marginTop: 4 }}>{r.date || "—"}</div>
            {r.next && <div className="mono faint" style={{ fontSize: 10.5, marginTop: 6 }}>next · {shortHash(r.next)}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---- one exploit card ---- */
function ExploitCard({ e, index }) {
  const detection = detectionState(e);
  const update = updateState(e);
  const detectionMeta = DETECTION_META[detection];
  const updateMeta = UPDATE_META[update];
  const [ref, inView, instant] = useInView({ threshold: 0.2, rootMargin: "0px 0px -4% 0px" });
  const unc = Number.isFinite(e.uncPercentage) ? e.uncPercentage : null;
  const sunc = Number.isFinite(e.suncPercentage) ? e.suncPercentage : null;

  return (
    <div
      ref={ref}
      className="card"
      style={{
        padding: 18, display: "flex", flexDirection: "column", gap: 13,
        opacity: inView ? 1 : 0,
        transform: inView ? "none" : "translateY(16px)",
        transition: instant ? "none" : `opacity 0.5s var(--ease) ${Math.min(index * 40, 360)}ms, transform 0.5s var(--ease) ${Math.min(index * 40, 360)}ms`,
      }}
    >
      <div className="row between" style={{ alignItems: "flex-start", gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 15.5, letterSpacing: "-0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.title}</div>
          <div className="mono faint" style={{ fontSize: 11, marginTop: 3 }}>{e.version || "—"} · {platformLabel(e)}</div>
        </div>
        <div className="row" style={{ gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
          <span className={`status ${detectionMeta.cls}`} style={{ flexShrink: 0 }}><span className="dot" />{detectionMeta.label}</span>
          <span className={`status ${updateMeta.cls}`} style={{ flexShrink: 0 }}><span className="dot" />{updateMeta.label}</span>
        </div>
      </div>

      <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
        <span className="spec-pill">{e.free ? "Free" : (e.cost || "Paid")}</span>
        {unc != null && <span className="spec-pill"><Icon name="check" size={12} />UNC {unc}%</span>}
        {sunc != null && <span className="spec-pill"><Icon name="shield" size={12} />sUNC {sunc}%</span>}
        {e.keysystem && <span className="spec-pill"><Icon name="key" size={12} />Key system</span>}
      </div>

      <div className="row between" style={{ marginTop: "auto", alignItems: "center" }}>
        <span className="faint mono" style={{ fontSize: 10.5 }}>{e.updatedDate || ""}</span>
        <div className="row" style={{ gap: 6 }}>
          {e.discordlink && <a className="st-icbtn" href={e.discordlink} target="_blank" rel="noopener noreferrer" title="Discord"><Icon name="discord" size={14} /></a>}
          {e.websitelink && <a className="st-icbtn" href={e.websitelink} target="_blank" rel="noopener noreferrer" title="Website"><Icon name="arrowUR" size={14} /></a>}
          {!e.free && e.purchaselink && <a className="btn btn-accent btn-sm" href={e.purchaselink} target="_blank" rel="noopener noreferrer"><Icon name="wallet" size={13} /> Get</a>}
        </div>
      </div>
    </div>
  );
}

function Status({ go }) {
  const [data, setData] = React.useState(null);
  const [error, setError] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [spinning, setSpinning] = React.useState(false);
  const [lastUpdate, setLastUpdate] = React.useState(null);
  const [detectionFilter, setDetectionFilter] = React.useState("all");
  const [updateFilter, setUpdateFilter] = React.useState("all");
  const [freeOnly, setFreeOnly] = React.useState(false);
  const [query, setQuery] = React.useState("");

  const load = React.useCallback(async () => {
    try {
      const res = await fetch("/api/status", { headers: { accept: "application/json" } });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Status ${res.status}`);
      setData(json);
      setError(null);
      setLastUpdate(new Date());
    } catch (e) {
      setError(e.message || "Could not load status");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
    const id = setInterval(load, 60000);
    return () => clearInterval(id);
  }, [load]);

  const refresh = () => {
    setSpinning(true);
    load().finally(() => setTimeout(() => setSpinning(false), 650));
  };

  const exploits = (data?.exploits || []).filter((e) => !e.hidden);
  const counts = countExploitStatuses(exploits);

  const visible = exploits
    .filter((e) => matchesExploitFilters(e, { detection: detectionFilter, update: updateFilter, freeOnly, query }))
    .sort((a, b) => {
      const d = exploitSortRank(a) - exploitSortRank(b);
      return d !== 0 ? d : (a.index ?? 999) - (b.index ?? 999);
    });

  const overall = counts.detected > 0 ? "down" : counts.notUpdated > 0 ? "warn" : "ok";
  const headline = {
    ok: { a: "Exploits are", b: "working", color: "var(--ok)" },
    warn: { a: "Some are", b: "not updated", color: "var(--warn)" },
    down: { a: "Some are", b: "detected", color: "var(--down)" },
  }[overall];

  return (
    <div className="fade-in">
      <style>{`
        @keyframes blink { 0%,49%{opacity:1} 50%,100%{opacity:0} }
        .blink-cursor { animation: blink 1.1s step-end infinite; color: var(--accent-hi); margin-left: 2px; }
        .seg-btn { font-family: var(--mono); font-size: 11.5px; letter-spacing: 0.04em; text-transform: uppercase; padding: 7px 14px; border-radius: var(--r-xs); color: var(--text-3); background: transparent; transition: all 0.15s var(--ease); }
        .seg-btn.on { color: var(--text); background: var(--surface-2); }
        .st-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
        .st-hero-grid { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr); gap: 48px; align-items: center; }
        .st-hero-panel { min-width: 0; }
        .st-refresh-row { display: flex; }
        .st-tools { display: flex; align-items: center; justify-content: flex-end; gap: 10px; flex-wrap: wrap; }
        .st-filter { display: flex; gap: 4px; padding: 4px; background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-sm); }
        .st-free { border: 1px solid var(--border-soft); background: var(--surface); }
        .st-search { display: flex; align-items: center; gap: 9px; height: 40px; padding: 0 14px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-sm); color: var(--text-3); min-width: 200px; }
        .st-search input { background: none; border: none; outline: none; color: var(--text); font-size: 13.5px; width: 100%; }
        .st-icbtn { width: 34px; height: 34px; display: grid; place-items: center; border-radius: var(--r-sm); border: 1px solid var(--border); background: var(--surface-2); color: var(--text-2); transition: all 0.15s var(--ease); }
        .st-icbtn:hover { background: var(--surface-3); color: var(--text); border-color: var(--border-strong); }
        .skeleton { background: linear-gradient(100deg, var(--surface-2) 30%, var(--surface-3) 50%, var(--surface-2) 70%); background-size: 200% 100%; animation: stShimmer 1.3s var(--ease) infinite; }
        @keyframes stShimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        @media (max-width: 900px) {
          .st-hero-grid { grid-template-columns: 1fr !important; gap: 30px !important; }
          .st-hero-panel { width: 100%; max-width: 100%; }
          .st-tools { justify-content: flex-start; align-items: stretch; width: 100%; }
          .st-search { width: 100%; min-width: 0; }
          .st-filter { width: 100%; overflow-x: auto; }
          .seg-btn { flex: 0 0 auto; }
        }
        @media (max-width: 560px) {
          .st-refresh-row { flex-wrap: wrap; }
          .st-version-grid { grid-template-columns: 1fr !important; }
          .st-version-row { border-right: none !important; border-bottom: 1px solid var(--border-soft) !important; }
          .st-version-row:last-child { border-bottom: none !important; }
        }
      `}</style>

      {/* ============ HERO ============ */}
      <section style={{ position: "relative", overflow: "hidden", paddingTop: 64, paddingBottom: 48 }}>
        <div className="glow-violet" style={{ width: 560, height: 380, top: -160, right: -60, opacity: 0.38 }} />
        <div className="container st-hero-grid" style={{ position: "relative" }}>
          <div className="fade-up">
            <div className="row gap-sm" style={{ marginBottom: 18 }}>
              <span className="eyebrow">Roblox status</span>
              <span className={`status ${overall}`} style={{ fontSize: 12.5 }}><span className="dot" /> Live</span>
            </div>
            <h1 className="display" style={{ fontSize: "clamp(38px, 5vw, 60px)" }}>
              {headline.a}<br />
              <span style={{ color: headline.color }}>{headline.b}.</span>
            </h1>
            <p className="muted" style={{ fontSize: 16, lineHeight: 1.6, marginTop: 18, maxWidth: 460 }}>
              Live executor + Roblox version tracking, pulled straight from WhatExploitsAreOnline. {counts.working} working - {counts.notUpdated} not updated - {counts.detected} detected.
            </p>
            <div className="row gap st-refresh-row" style={{ marginTop: 26, alignItems: "center" }}>
              <button className="btn btn-ghost" onClick={refresh}>
                <span style={{ display: "inline-flex", transition: "transform 0.6s var(--ease)", transform: spinning ? "rotate(360deg)" : "none" }}>
                  <Icon name="refresh" size={15} />
                </span>
                Refresh
              </button>
              <span className="faint mono" style={{ fontSize: 12 }}>
                {lastUpdate ? `updated ${timeAgo(lastUpdate.toISOString())}` : loading ? "checking…" : ""}
                <span className="blink-cursor">▌</span>
              </span>
            </div>
          </div>

          <div className="fade-up st-hero-panel">
            {error && !data
              ? <div className="card" style={{ padding: 22 }}>
                  <div className="row gap-sm" style={{ color: "var(--warn)" }}><Icon name="bolt" size={16} /> <b>Status feed unavailable</b></div>
                  <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>{String(error)}</p>
                  <button className="btn btn-outline btn-sm" style={{ marginTop: 14 }} onClick={refresh}><Icon name="refresh" size={13} /> Try again</button>
                </div>
              : <VersionPanel versions={data?.versions} />}
          </div>
        </div>
      </section>

      {/* ============ EXPLOITS ============ */}
      <section className="container" style={{ marginBottom: 80 }}>
        <Reveal className="row between" style={{ marginBottom: 18, alignItems: "flex-end", flexWrap: "wrap", gap: 14, display: "flex" }}>
          <div>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Executors</div>
            <h2 className="display" style={{ fontSize: 26 }}>Exploit status</h2>
          </div>
          <div className="st-tools">
            <div className="st-search"><Icon name="search" size={14} /><input placeholder="Search executors..." value={query} onChange={(e) => setQuery(e.target.value)} /></div>
            <div className="st-filter">
              <button className={`seg-btn ${detectionFilter === "all" ? "on" : ""}`} onClick={() => setDetectionFilter("all")}>All {counts.all}</button>
              <button className={`seg-btn ${detectionFilter === "undetected" ? "on" : ""}`} onClick={() => setDetectionFilter("undetected")}>Undetected {counts.undetected}</button>
              <button className={`seg-btn ${detectionFilter === "detected" ? "on" : ""}`} onClick={() => setDetectionFilter("detected")}>Detected {counts.detected}</button>
            </div>
            <div className="st-filter">
              <button className={`seg-btn ${updateFilter === "all" ? "on" : ""}`} onClick={() => setUpdateFilter("all")}>Any update</button>
              <button className={`seg-btn ${updateFilter === "working" ? "on" : ""}`} onClick={() => setUpdateFilter("working")}>Working {counts.working}</button>
              <button className={`seg-btn ${updateFilter === "not_updated" ? "on" : ""}`} onClick={() => setUpdateFilter("not_updated")}>Not updated {counts.notUpdated}</button>
            </div>
            <button className={`seg-btn st-free ${freeOnly ? "on" : ""}`} onClick={() => setFreeOnly((v) => !v)}>Free {counts.free}</button>
          </div>
        </Reveal>

        {loading && !data ? (
          <div className="st-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="card" style={{ padding: 18, height: 150, opacity: 0.5 }}>
                <div className="skeleton" style={{ height: 16, width: "55%", borderRadius: 6 }} />
                <div className="skeleton" style={{ height: 12, width: "35%", borderRadius: 6, marginTop: 10 }} />
                <div className="skeleton" style={{ height: 26, width: "70%", borderRadius: 8, marginTop: 18 }} />
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="card" style={{ padding: "48px 20px", textAlign: "center" }}>
            <div style={{ display: "grid", placeItems: "center", marginBottom: 12, color: "var(--text-3)" }}><Icon name="search" size={26} /></div>
            <div style={{ fontWeight: 600 }}>No executors match</div>
            <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>Try a different filter or search.</p>
          </div>
        ) : (
          <div className="st-grid">
            {visible.map((e, i) => <ExploitCard key={e._id || e.title} e={e} index={i} />)}
          </div>
        )}

        <div className="faint mono" style={{ fontSize: 11, marginTop: 22, textAlign: "center" }}>
          Status data from <a href="https://weao.xyz" target="_blank" rel="noopener noreferrer" style={{ color: "var(--text-3)" }}>whatexploitsareonline</a>
        </div>
      </section>
    </div>
  );
}

Object.assign(window, { Status });
