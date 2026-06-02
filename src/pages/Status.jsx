import React from 'react';
import {
  countExploitStatuses,
  detectionState,
  exploitSortRank,
  matchesExploitFilters,
  updateState,
} from "../lib/status-model.js";

/* CheapKeyz - WEAO live status page.
 * Status data is sourced from WhatExploitsAreOnline through /api/status.
 */

const DETECTION_META = {
  undetected: { cls: "ok", label: "Undetected" },
  detected: { cls: "down", label: "Detected" },
};

const UPDATE_META = {
  working: { cls: "ok", label: "Working" },
  not_updated: { cls: "warn", label: "Not updated" },
};

function platformLabel(exploit) {
  const type = String(exploit?.extype || exploit?.type || "").toLowerCase();
  const kind = type.includes("external") ? "External" : type.includes("executor") ? "Executor" : "Tool";
  return `${exploit?.platform || "Windows"} ${kind}`;
}

function shortHash(value) {
  if (!value) return "-";
  const cleaned = String(value).replace(/^version-/, "");
  return cleaned.length > 14 ? `${cleaned.slice(0, 14)}...` : cleaned;
}

function timeAgo(date) {
  if (!date) return "";
  const seconds = Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.round(minutes / 60)}h ago`;
}

function VersionPanel({ versions }) {
  const current = versions?.current || {};
  const future = versions?.future || {};
  const past = versions?.past || {};
  const headline = current.WindowsResponse?.version || shortHash(current.Windows);
  const rows = [
    { key: "Windows", icon: "grid", hash: current.Windows, date: current.WindowsDate, next: future.Windows, prev: past.Windows },
    { key: "Mac", icon: "layers", hash: current.Mac, date: current.MacDate, next: future.Mac, prev: past.Mac },
    { key: "Android", icon: "bolt", hash: current.Android, date: current.AndroidDate },
    { key: "iOS", icon: "sparkle", hash: current.iOS, date: current.iOSDate },
  ];

  return (
    <div className="card st-version">
      <div className="st-version-head">
        <div className="row gap-sm" style={{ marginBottom: 10 }}>
          <span className="eyebrow">Current Roblox version</span>
          <span className="status ok" style={{ fontSize: 12 }}><span className="dot" /> Live</span>
        </div>
        <div className="mono st-version-main">{headline || "-"}</div>
        <div className="mono faint st-version-hash">{current.Windows || "unknown"}{current.WindowsDate ? ` | ${current.WindowsDate}` : ""}</div>
      </div>

      <div className="st-version-grid">
        {rows.map((row, index) => (
          <div key={row.key} className="st-version-cell">
            <div className="row gap-sm" style={{ marginBottom: 8 }}>
              <span className="st-platform-icon"><Icon name={row.icon} size={15} /></span>
              <span style={{ fontWeight: 600, fontSize: 14 }}>{row.key}</span>
            </div>
            <div className="mono st-platform-hash">{shortHash(row.hash)}</div>
            <div className="faint" style={{ fontSize: 11, marginTop: 4 }}>{row.date || "-"}</div>
            {row.next && <div className="mono faint" style={{ fontSize: 10.5, marginTop: 6 }}>next | {shortHash(row.next)}</div>}
            {row.prev && <div className="mono faint" style={{ fontSize: 10.5, marginTop: 4 }}>prev | {shortHash(row.prev)}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

function ExploitCard({ exploit, index }) {
  const detection = detectionState(exploit);
  const update = updateState(exploit);
  const detectionMeta = DETECTION_META[detection] || DETECTION_META.undetected;
  const updateMeta = UPDATE_META[update] || UPDATE_META.not_updated;
  const [ref, inView, instant] = useInView({ threshold: 0.2, rootMargin: "0px 0px -4% 0px" });
  const unc = Number.isFinite(exploit?.uncPercentage) ? exploit.uncPercentage : null;
  const sunc = Number.isFinite(exploit?.suncPercentage) ? exploit.suncPercentage : null;

  return (
    <article
      ref={ref}
      className="card st-exploit-card"
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? "none" : "translateY(16px)",
        transition: instant ? "none" : `opacity 0.5s var(--ease) ${Math.min(index * 40, 360)}ms, transform 0.5s var(--ease) ${Math.min(index * 40, 360)}ms`,
      }}
    >
      <div className="row between st-exploit-top">
        <div style={{ minWidth: 0 }}>
          <div className="st-exploit-title">{exploit?.title || "Unknown executor"}</div>
          <div className="mono faint st-exploit-meta">{exploit?.version || "-"} | {platformLabel(exploit)}</div>
        </div>
        <div className="st-exploit-badges">
          <StatusBadge status={detectionMeta.cls} label={detectionMeta.label} />
          <StatusBadge status={updateMeta.cls} label={updateMeta.label} />
        </div>
      </div>

      <div className="st-pill-row">
        <span className="spec-pill">{exploit?.free ? "Free" : (exploit?.cost || "Paid")}</span>
        {unc != null && <span className="spec-pill"><Icon name="check" size={12} />UNC {unc}%</span>}
        {sunc != null && <span className="spec-pill"><Icon name="shield" size={12} />sUNC {sunc}%</span>}
        {exploit?.keysystem && <span className="spec-pill"><Icon name="key" size={12} />Key system</span>}
      </div>

      <div className="row between st-exploit-foot">
        <span className="faint mono" style={{ fontSize: 10.5 }}>{exploit?.updatedDate || ""}</span>
        <div className="row" style={{ gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {exploit?.discordlink && <a className="st-icbtn" href={exploit.discordlink} target="_blank" rel="noopener noreferrer" title="Discord"><Icon name="discord" size={14} /></a>}
          {exploit?.websitelink && <a className="st-icbtn" href={exploit.websitelink} target="_blank" rel="noopener noreferrer" title="Website"><Icon name="arrowUR" size={14} /></a>}
          {!exploit?.free && exploit?.purchaselink && <a className="btn btn-accent btn-sm" href={exploit.purchaselink} target="_blank" rel="noopener noreferrer"><Icon name="wallet" size={13} /> Get</a>}
        </div>
      </div>
    </article>
  );
}

function Status() {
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
      window.CK_STATUS_EXPLOITS = Array.isArray(json.exploits) ? json.exploits : [];
    } catch (caught) {
      setError(caught?.message || "Could not load status");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
    const id = window.setInterval(load, 60000);
    return () => window.clearInterval(id);
  }, [load]);

  const refresh = () => {
    setSpinning(true);
    load().finally(() => window.setTimeout(() => setSpinning(false), 650));
  };

  const exploits = (data?.exploits || []).filter((exploit) => !exploit?.hidden);
  const counts = countExploitStatuses(exploits);
  const visible = exploits
    .filter((exploit) => matchesExploitFilters(exploit, { detection: detectionFilter, update: updateFilter, freeOnly, query }))
    .sort((a, b) => {
      const rank = exploitSortRank(a) - exploitSortRank(b);
      return rank || (a.index ?? 999) - (b.index ?? 999);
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
        .st-hero { position: relative; overflow: hidden; padding: 64px 0 48px; }
        .st-hero-inner { position: relative; display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(320px, 0.95fr); gap: 48px; align-items: center; }
        .st-version { padding: 0; overflow: hidden; box-shadow: var(--sh-lg); border-color: var(--border); }
        .st-version-head { padding: 26px 28px; border-bottom: 1px solid var(--border-soft); }
        .st-version-main { font-size: clamp(26px, 4vw, 40px); font-weight: 700; letter-spacing: 0; line-height: 1.05; }
        .st-version-hash { font-size: 12px; margin-top: 8px; word-break: break-all; }
        .st-version-grid { display: grid; grid-template-columns: 1fr 1fr; }
        .st-version-cell { padding: 16px 20px; border-bottom: 1px solid var(--border-soft); border-right: 1px solid var(--border-soft); min-width: 0; }
        .st-version-cell:nth-child(2n) { border-right: 0; }
        .st-version-cell:nth-last-child(-n+2) { border-bottom: 0; }
        .st-platform-icon { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; background: var(--surface-2); border: 1px solid var(--border-soft); color: var(--accent-hi); flex-shrink: 0; }
        .st-platform-hash { font-size: 12.5px; color: var(--text-2); word-break: break-all; }
        .st-tools { display: flex; align-items: center; justify-content: flex-end; gap: 10px; flex-wrap: wrap; }
        .st-filter { display: flex; gap: 4px; padding: 4px; background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-sm); overflow-x: auto; max-width: 100%; }
        .seg-btn { font-family: var(--mono); font-size: 11.5px; letter-spacing: 0.04em; text-transform: uppercase; padding: 7px 14px; border-radius: var(--r-xs); color: var(--text-3); background: transparent; white-space: nowrap; transition: all 0.15s var(--ease); }
        .seg-btn.on { color: var(--text); background: var(--surface-2); }
        .st-free { border: 1px solid var(--border-soft); background: var(--surface); }
        .st-search { display: flex; align-items: center; gap: 9px; height: 40px; padding: 0 14px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-sm); color: var(--text-3); min-width: 200px; }
        .st-search input { background: none; border: none; outline: none; color: var(--text); font-size: 13.5px; width: 100%; min-width: 0; }
        .st-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
        .st-exploit-card { padding: 18px; display: flex; flex-direction: column; gap: 13px; min-height: 164px; }
        .st-exploit-top { align-items: flex-start; gap: 10px; }
        .st-exploit-title { font-weight: 600; font-size: 15.5px; letter-spacing: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .st-exploit-meta { font-size: 11px; margin-top: 3px; }
        .st-exploit-badges { display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
        .st-pill-row { display: flex; gap: 6px; flex-wrap: wrap; }
        .st-exploit-foot { margin-top: auto; align-items: center; gap: 10px; }
        .st-icbtn { width: 34px; height: 34px; display: grid; place-items: center; border-radius: var(--r-sm); border: 1px solid var(--border); background: var(--surface-2); color: var(--text-2); transition: all 0.15s var(--ease); }
        .st-icbtn:hover { background: var(--surface-3); color: var(--text); border-color: var(--border-strong); }
        .skeleton { background: linear-gradient(100deg, var(--surface-2) 30%, var(--surface-3) 50%, var(--surface-2) 70%); background-size: 200% 100%; animation: stShimmer 1.3s var(--ease) infinite; }
        @keyframes stShimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        @media (max-width: 980px) {
          .st-hero-inner { grid-template-columns: 1fr; gap: 28px; }
          .st-tools { justify-content: flex-start; }
        }
        @media (max-width: 640px) {
          .st-hero { padding-top: 42px; }
          .st-version-grid { grid-template-columns: 1fr; }
          .st-version-cell { border-right: 0; }
          .st-version-cell:nth-last-child(2) { border-bottom: 1px solid var(--border-soft); }
          .st-tools, .st-filter, .st-search { width: 100%; }
          .st-exploit-top, .st-exploit-foot { align-items: flex-start; flex-direction: column; }
          .st-exploit-badges { justify-content: flex-start; }
        }
      `}</style>

      <section className="st-hero">
        <div className="container st-hero-inner">
          <div className="fade-up">
            <div className="row gap-sm" style={{ marginBottom: 18 }}>
              <span className="eyebrow">Roblox status</span>
              <span className={`status ${overall}`} style={{ fontSize: 12.5 }}><span className="dot" /> WEAO live</span>
            </div>
            <h1 className="display" style={{ fontSize: "clamp(38px, 5vw, 60px)" }}>
              {headline.a}<br />
              <span style={{ color: headline.color }}>{headline.b}.</span>
            </h1>
            <p className="muted" style={{ fontSize: 16, lineHeight: 1.6, marginTop: 18, maxWidth: 470 }}>
              Live executor and Roblox version tracking, pulled from WhatExploitsAreOnline. {counts.working} working - {counts.notUpdated} not updated - {counts.detected} detected.
            </p>
            <div className="row gap" style={{ marginTop: 26, alignItems: "center", flexWrap: "wrap" }}>
              <button className="btn btn-ghost" onClick={refresh}>
                <span style={{ display: "inline-flex", transition: "transform 0.6s var(--ease)", transform: spinning ? "rotate(360deg)" : "none" }}>
                  <Icon name="refresh" size={15} />
                </span>
                Refresh
              </button>
              <span className="faint mono" style={{ fontSize: 12 }}>
                {lastUpdate ? `updated ${timeAgo(lastUpdate.toISOString())}` : loading ? "checking..." : ""}
                <span className="blink-cursor">|</span>
              </span>
            </div>
          </div>

          <div className="fade-up">
            {error && !data ? (
              <div className="card" style={{ padding: 22 }}>
                <div className="row gap-sm" style={{ color: "var(--warn)" }}><Icon name="bolt" size={16} /> <b>Status feed unavailable</b></div>
                <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>{String(error)}</p>
                <button className="btn btn-outline btn-sm" style={{ marginTop: 14 }} onClick={refresh}><Icon name="refresh" size={13} /> Try again</button>
              </div>
            ) : (
              <VersionPanel versions={data?.versions} />
            )}
          </div>
        </div>
      </section>

      <section className="container" style={{ marginBottom: 80 }}>
        <Reveal className="row between" style={{ marginBottom: 18, alignItems: "flex-end", flexWrap: "wrap", gap: 14, display: "flex" }}>
          <div>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Executors</div>
            <h2 className="display" style={{ fontSize: 26 }}>Exploit status</h2>
          </div>
          <div className="st-tools">
            <div className="st-search"><Icon name="search" size={14} /><input placeholder="Search executors..." value={query} onChange={(event) => setQuery(event.target.value)} /></div>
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
            <button className={`seg-btn st-free ${freeOnly ? "on" : ""}`} onClick={() => setFreeOnly((value) => !value)}>Free {counts.free}</button>
          </div>
        </Reveal>

        {loading && !data ? (
          <div className="st-grid">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="card" style={{ padding: 18, height: 150, opacity: 0.5 }}>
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
            {visible.map((exploit, index) => <ExploitCard key={exploit?._id || exploit?.id || exploit?.title || index} exploit={exploit} index={index} />)}
          </div>
        )}

        <div className="faint mono" style={{ fontSize: 11, marginTop: 22, textAlign: "center" }}>
          Status data from <a href="https://weao.xyz" target="_blank" rel="noopener noreferrer" style={{ color: "var(--text-3)" }}>WhatExploitsAreOnline</a>
        </div>
      </section>
    </div>
  );
}

Object.assign(window, { Status });
