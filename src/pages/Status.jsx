import React from 'react';

/* CheapKeyz — Status Page (rebuilt)
 *
 * Live operational status for every product + the Roblox environment.
 * Signature elements: live-monitor terminal panel, 90-day uptime bars,
 * grouped/expandable service rows, and an incident timeline.
 *
 * Wiring to a real backend later:
 * - Replace MOCK_STATUSES / INCIDENTS with API calls (e.g. /api/status)
 * - Poll every 30–60s with setInterval and reset `lastUpdate`
 * - Uptime bars read a `history` array per service; generate server-side
 */

/* deterministic per-service uptime history (stable across renders) */
function buildHistory(seed, status, days) {
  let s = 7;
  for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const rng = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const bars = [];
  for (let i = 0; i < days; i++) {
    const recent = i >= days - 3;
    const r = rng();
    let st = "ok";
    if (status === "down" && recent) st = r < 0.72 ? "down" : "warn";
    else if (status === "warn" && recent) st = r < 0.62 ? "warn" : "ok";
    else if (r < 0.010) st = "down";
    else if (r < 0.045) st = "warn";
    bars.push(st);
  }
  return bars;
}
function uptimePct(history) {
  let bad = 0;
  for (const b of history) bad += b === "down" ? 1 : b === "warn" ? 0.4 : 0;
  return (100 - (bad / history.length) * 100);
}

const STATUS_META = {
  ok:   { color: "var(--ok)",   label: "Operational", sect: "Operational" },
  warn: { color: "var(--warn)", label: "Degraded",    sect: "Degraded" },
  down: { color: "var(--down)", label: "Offline",     sect: "Offline" },
};
/* useInView, Reveal, prefersStill are shared from components.jsx (on window) */

/* ---- 90/60-day uptime bar strip ---- */
/* play: undefined = static; true/false = animate scaleY draw-up (staggered) */
function UptimeBars({ history, height = 30, play, instant }) {
  const animated = play !== undefined;
  return (
    <div className="row" style={{ gap: 2, alignItems: "stretch", height, width: "100%" }}>
      {history.map((st, i) => {
        const baseOpacity = st === "ok" ? 0.55 : 0.95;
        return (
          <div
            key={i}
            title={STATUS_META[st].label}
            style={{
              flex: 1,
              minWidth: 2,
              borderRadius: 2,
              background: STATUS_META[st].color,
              opacity: animated && !play ? 0 : baseOpacity,
              transformOrigin: "bottom",
              transform: animated ? `scaleY(${play ? 1 : 0})` : "none",
              transition: animated
                ? (instant
                    ? "none"
                    : `transform 0.5s var(--ease) ${Math.min(i * 7, 520)}ms, opacity 0.4s var(--ease) ${Math.min(i * 7, 520)}ms`)
                : "opacity 0.15s var(--ease)",
              willChange: animated ? "transform" : "auto",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = play === false ? "0" : String(baseOpacity))}
          />
        );
      })}
    </div>
  );
}

/* ---- live-monitor terminal panel (echoes the home hero loader) ---- */
function MonitorPanel({ robloxVersion, counts, total, avgUptime, lastUpdate }) {
  const still = prefersStill();
  const [tick, setTick] = React.useState(0);
  const [boot, setBoot] = React.useState(still ? 9 : 0);     // how many boot steps revealed
  const [barsPlay, setBarsPlay] = React.useState(still);
  React.useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);
  React.useEffect(() => {
    if (prefersStill()) { setBoot(9); setBarsPlay(true); return; }
    const steps = [0, 1, 2, 3, 4].map((n) => setTimeout(() => setBoot(n + 1), 280 + n * 230));
    const b = setTimeout(() => setBarsPlay(true), 740);
    return () => { steps.forEach(clearTimeout); clearTimeout(b); };
  }, []);
  const secs = Math.max(0, Math.round((Date.now() - lastUpdate.getTime()) / 1000));
  const line = (i) => ({
    opacity: boot > i ? 1 : 0,
    transform: boot > i ? "none" : "translateY(6px)",
    transition: "opacity 0.4s var(--ease), transform 0.4s var(--ease)",
  });

  return (
    <div className="card" style={{ padding: 0, overflow: "hidden", boxShadow: "var(--sh-lg)", borderColor: "var(--border)" }}>
      <div className="row between" style={{ borderBottom: "1px solid var(--border-soft)", background: "oklch(0.16 0.007 274)", padding: "12px 16px" }}>
        <div className="row gap-sm">
          <span style={{ width: 9, height: 9, borderRadius: 50, background: "var(--down)", opacity: 0.7 }} />
          <span style={{ width: 9, height: 9, borderRadius: 50, background: "var(--warn)", opacity: 0.7 }} />
          <span style={{ width: 9, height: 9, borderRadius: 50, background: "var(--ok)", opacity: 0.7 }} />
        </div>
        <span className="mono" style={{ fontSize: 11.5, color: "var(--text-3)" }}>cheapkeyz · monitor</span>
        <LogoMark size={18} />
      </div>

      <div style={{ padding: 20 }}>
        <div className="mono" style={{ fontSize: 12.5, lineHeight: 1.95, color: "var(--text-3)" }}>
          <div style={line(0)}><span style={{ color: "var(--accent-hi)" }}>›</span> polling roblox environment…</div>
          <div style={line(1)}><span style={{ color: "var(--ok)" }}>✓</span> roblox <span style={{ color: "var(--text-2)" }}>{robloxVersion}</span> · stable</div>
          <div style={line(2)}><span style={{ color: "var(--ok)" }}>✓</span> {total} services checked · <span style={{ color: "var(--text-2)" }}>{secs}s ago</span><span className="blink-cursor">▌</span></div>
        </div>

        <div style={{ marginTop: 16, padding: "14px 16px", borderRadius: "var(--r-sm)", background: "oklch(0.13 0.006 274)", border: "1px solid var(--border)", ...line(3) }}>
          <div className="row between" style={{ marginBottom: 10 }}>
            <span className="eyebrow" style={{ fontSize: 10 }}>Fleet uptime · 90d</span>
            <span className="mono" style={{ fontSize: 13, fontWeight: 600, color: "var(--ok)" }}>{avgUptime.toFixed(2)}%</span>
          </div>
          <UptimeBars history={buildHistory("fleet-avg-monitor", "ok", 72)} height={26} play={barsPlay} />
        </div>

        <div className="row" style={{ marginTop: 16, gap: 0, ...line(4) }}>
          {[
            { k: "ok", n: counts.ok },
            { k: "warn", n: counts.warn },
            { k: "down", n: counts.down },
          ].map((c, i) => (
            <div key={c.k} style={{ flex: 1, paddingRight: 14, marginRight: 14, borderRight: i < 2 ? "1px solid var(--border-soft)" : "none" }}>
              <div className="row gap-sm" style={{ alignItems: "center" }}>
                <span style={{ width: 7, height: 7, borderRadius: 50, background: STATUS_META[c.k].color }} />
                <span className="mono" style={{ fontSize: 20, fontWeight: 600, color: "var(--text)" }}>{c.n}</span>
              </div>
              <div className="faint" style={{ fontSize: 11.5, marginTop: 3 }}>{STATUS_META[c.k].sect}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---- one service row (DRY — used for every status) ---- */
function ServiceRow({ p, st, history, expanded, onToggle }) {
  const meta = STATUS_META[st.status];
  const up = uptimePct(history);
  const [ref, inView, instant] = useInView({ threshold: 0.4, rootMargin: "0px 0px -4% 0px" });
  return (
    <div
      ref={ref}
      style={{
        borderBottom: "1px solid var(--border-soft)",
        opacity: inView ? 1 : 0,
        transform: inView ? "none" : "translateY(14px)",
        transition: instant ? "none" : "opacity 0.55s var(--ease), transform 0.55s var(--ease)",
      }}
    >
      <div
        className="svc-row"
        onClick={onToggle}
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(150px, 1.5fr) minmax(140px, 2fr) 78px 96px 30px",
          alignItems: "center",
          gap: 18,
          padding: "16px 20px",
          cursor: "pointer",
        }}
      >
        {/* name + status */}
        <div className="row gap" style={{ minWidth: 0 }}>
          <span className={`status ${st.status}`}><span className="dot" /></span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 14.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</div>
            <div className="faint mono" style={{ fontSize: 10.5, letterSpacing: "0.04em", textTransform: "uppercase", marginTop: 3 }}>{p.tier}</div>
          </div>
        </div>

        {/* uptime bars */}
        <div className="svc-bars">
          <UptimeBars history={history} height={28} play={inView} instant={instant} />
        </div>

        {/* uptime % */}
        <div style={{ textAlign: "right" }}>
          <div className="mono" style={{ fontSize: 14, fontWeight: 600, color: meta.color }}>{up.toFixed(2)}%</div>
          <div className="faint" style={{ fontSize: 10.5, marginTop: 2 }}>90-day</div>
        </div>

        {/* version + last */}
        <div style={{ textAlign: "right" }}>
          <div className="mono" style={{ fontSize: 13, color: "var(--text-2)" }}>{st.version}</div>
          <div className="faint" style={{ fontSize: 10.5, marginTop: 2 }}>{st.lastUpdate}</div>
        </div>

        <div style={{ display: "grid", placeItems: "center", color: "var(--text-3)", transform: expanded ? "rotate(90deg)" : "none", transition: "transform 0.2s var(--ease)" }}>
          <Icon name="chevronR" size={16} />
        </div>
      </div>

      {expanded && (
        <div className="fade-in" style={{ padding: "0 20px 20px", display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 20 }}>
          <div>
            {st.message && (
              <div className="row gap-sm" style={{ alignItems: "flex-start", padding: "11px 13px", borderRadius: "var(--r-sm)", background: st.status === "down" ? "var(--down-bg)" : "var(--warn-bg)", border: `1px solid ${st.status === "down" ? "var(--down-line, var(--border))" : "var(--warn-line, var(--border))"}`, marginBottom: 12 }}>
                <span style={{ marginTop: 1 }}><Icon name="bolt" size={14} style={{ color: meta.color }} /></span>
                <span style={{ fontSize: 12.5, lineHeight: 1.5, color: "var(--text-2)" }}>{st.message}</span>
              </div>
            )}
            <p className="muted" style={{ fontSize: 12.5, lineHeight: 1.6 }}>{p.tagline}</p>
            <div className="row" style={{ flexWrap: "wrap", gap: 6, marginTop: 12 }}>
              <span className="spec-pill"><Icon name="layers" size={12} />{p.platform.join(" · ")}</span>
              <span className="spec-pill"><Icon name="gauge" size={12} />{p.arch}</span>
              <span className="spec-pill"><Icon name="clock" size={12} />Checked {st.lastUpdate}</span>
            </div>
          </div>
          <div style={{ background: "oklch(0.13 0.006 274)", border: "1px solid var(--border-soft)", borderRadius: "var(--r-sm)", padding: 14 }}>
            <div className="eyebrow" style={{ fontSize: 10, marginBottom: 12 }}>Last 90 days</div>
            {[
              { l: "Operational", k: "ok" },
              { l: "Degraded", k: "warn" },
              { l: "Offline", k: "down" },
            ].map((r) => {
              const n = history.filter((b) => b === r.k).length;
              return (
                <div key={r.k} className="row between" style={{ padding: "5px 0" }}>
                  <span className="row gap-sm"><span style={{ width: 6, height: 6, borderRadius: 50, background: STATUS_META[r.k].color }} /><span style={{ fontSize: 12, color: "var(--text-2)" }}>{r.l}</span></span>
                  <span className="mono" style={{ fontSize: 12, color: "var(--text-3)" }}>{n} {n === 1 ? "day" : "days"}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---- incident timeline (reveals as it scrolls; spine draws in) ---- */
function IncidentItem({ inc, last }) {
  const [ref, inView, instant] = useInView({ threshold: 0.5, rootMargin: "0px 0px -6% 0px" });
  return (
    <div
      ref={ref}
      style={{
        position: "relative", paddingLeft: 30, paddingBottom: last ? 0 : 22,
        opacity: inView ? 1 : 0,
        transform: inView ? "none" : "translateX(18px)",
        transition: instant ? "none" : "opacity 0.55s var(--ease), transform 0.55s var(--ease)",
      }}
    >
      <span
        style={{
          position: "absolute", left: 0, top: 3, width: 15, height: 15, borderRadius: 50,
          background: "var(--bg)", border: `2px solid ${inc.color}`, display: "grid", placeItems: "center",
          transform: inView ? "scale(1)" : "scale(0.25)",
          transition: instant ? "none" : "transform 0.4s var(--ease) 0.08s",
        }}
      >
        <span style={{ width: 5, height: 5, borderRadius: 50, background: inc.color }} />
      </span>
      <div className="row between" style={{ marginBottom: 5, flexWrap: "wrap", gap: 6 }}>
        <div className="row gap-sm">
          <span className="badge" style={{ color: inc.color, borderColor: "var(--border)" }}>{inc.state}</span>
          <span style={{ fontWeight: 600, fontSize: 14.5 }}>{inc.title}</span>
        </div>
        <span className="mono faint" style={{ fontSize: 11.5 }}>{inc.time}</span>
      </div>
      <div className="mono" style={{ fontSize: 11, color: "var(--text-3)", marginBottom: 6 }}>{inc.svc}</div>
      <p className="muted" style={{ fontSize: 13, lineHeight: 1.55 }}>{inc.body}</p>
    </div>
  );
}

function Timeline({ incidents }) {
  const [ref, inView, instant] = useInView({ threshold: 0.06 });
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div
        style={{
          position: "absolute", left: 7, top: 6, bottom: 6, width: 1.5, background: "var(--border-soft)",
          transformOrigin: "top",
          transform: inView ? "scaleY(1)" : "scaleY(0)",
          transition: instant ? "none" : "transform 0.9s var(--ease)",
        }}
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {incidents.map((inc, i) => (
          <IncidentItem key={i} inc={inc} last={i === incidents.length - 1} />
        ))}
      </div>
    </div>
  );
}

function Status({ go }) {
  const { PRODUCTS } = window.CK;
  const [lastUpdate, setLastUpdate] = React.useState(new Date());
  const [spinning, setSpinning] = React.useState(false);
  const [filter, setFilter] = React.useState("all");
  const [expanded, setExpanded] = React.useState(null);

  const MOCK_STATUSES = {
    serotonin: { status: "ok", version: "v8.4.1", lastUpdate: "2 min ago" },
    nebula: { status: "ok", version: "v5.2.3", lastUpdate: "1 min ago" },
    eclipse: { status: "warn", version: "v6.1.0", lastUpdate: "just now", message: "Re-patching against the latest anti-cheat push. Injection is temporarily slower while signatures rotate." },
    halo: { status: "ok", version: "v3.8.6", lastUpdate: "5 min ago" },
    cipher: { status: "ok", version: "v2.4.2", lastUpdate: "3 min ago" },
    vortex: { status: "ok", version: "v4.1.7", lastUpdate: "7 min ago" },
    aurora: { status: "ok", version: "bundle", lastUpdate: "1 min ago" },
    specter: { status: "down", version: "v7.0.0", lastUpdate: "45 min ago", message: "Pulled offline for a security patch after a detection report. Sales are paused; active keys will be credited time." },
    zenith: { status: "ok", version: "v7.9.2", lastUpdate: "4 min ago" },
    onyx: { status: "warn", version: "v1.5.4", lastUpdate: "just now", message: "Minor key-system update rolling out in waves. Some users may need to re-generate a key." },
    helix: { status: "ok", version: "v3.2.1", lastUpdate: "6 min ago" },
    quantum: { status: "ok", version: "bundle", lastUpdate: "2 min ago" },
  };
  const robloxVersion = "0.665.0.0";

  const INCIDENTS = window.CK?.INCIDENTS || [];

  /* enrich + sort: issues first */
  const services = PRODUCTS
    .map((p) => {
      const st = MOCK_STATUSES[p.id] || { status: p.status || "ok", version: p.version || "live", lastUpdate: "live" };
      return { p, st, history: buildHistory(p.id, st.status, 72) };
    });

  const counts = {
    ok: services.filter((s) => s.st.status === "ok").length,
    warn: services.filter((s) => s.st.status === "warn").length,
    down: services.filter((s) => s.st.status === "down").length,
  };
  const total = services.length;
  const avgUptime = total ? services.reduce((a, s) => a + uptimePct(s.history), 0) / total : 100;

  const overall = counts.down > 0 ? "down" : counts.warn > 0 ? "warn" : "ok";
  const headline = {
    ok: { a: "All systems", b: "operational", color: "var(--ok)" },
    warn: { a: "Partial", b: "degradation", color: "var(--warn)" },
    down: { a: "Active", b: "incident", color: "var(--down)" },
  }[overall];

  const order = { down: 0, warn: 1, ok: 2 };
  const sorted = [...services].sort((a, b) => order[a.st.status] - order[b.st.status]);
  const visible = filter === "issues" ? sorted.filter((s) => s.st.status !== "ok") : sorted;

  const refresh = () => {
    setSpinning(true);
    setLastUpdate(new Date());
    setTimeout(() => setSpinning(false), 650);
  };

  /* subtle hero parallax tied to scroll */
  const [scrollY, setScrollY] = React.useState(0);
  React.useEffect(() => {
    const el = document.querySelector("#scrollroot") || window;
    const onScroll = () => setScrollY(el.scrollTop || window.scrollY || 0);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  /* group separators */
  const sections = [];
  let lastSect = null;
  for (const s of visible) {
    if (s.st.status !== lastSect) {
      sections.push({ type: "head", status: s.st.status });
      lastSect = s.st.status;
    }
    sections.push({ type: "row", s });
  }

  return (
    <div className="fade-in">
      <style>{`
        @keyframes blink { 0%,49%{opacity:1} 50%,100%{opacity:0} }
        .blink-cursor { animation: blink 1.1s step-end infinite; color: var(--accent-hi); margin-left: 2px; }
        .svc-row:hover { background: oklch(1 0 0 / 0.018); }
        .seg-btn { font-family: var(--mono); font-size: 11.5px; letter-spacing: 0.04em; text-transform: uppercase; padding: 7px 14px; border-radius: var(--r-xs); color: var(--text-3); background: transparent; transition: all 0.15s var(--ease); }
        .seg-btn.on { color: var(--text); background: var(--surface-2); }
        @media (max-width: 720px){ .svc-bars{ display:none } }
      `}</style>

      {/* ============ HERO ============ */}
      <section style={{ position: "relative", overflow: "hidden", paddingTop: 64, paddingBottom: 56 }}>
        <div className="grid-lines" style={{ position: "absolute", inset: 0, transform: `translateY(${scrollY * 0.06}px)`, maskImage: "radial-gradient(120% 90% at 75% 0%, #000 0%, transparent 72%)", WebkitMaskImage: "radial-gradient(120% 90% at 75% 0%, #000 0%, transparent 72%)" }} />
        <div className="glow-violet" style={{ width: 560, height: 380, top: -150, right: -60, opacity: 0.4, transform: `translateY(${scrollY * 0.28}px)` }} />
        <div className="container" style={{ position: "relative", display: "grid", gridTemplateColumns: "1.05fr 0.95fr", gap: 48, alignItems: "center" }}>
          {/* left */}
          <div className="fade-up">
            <div className="row gap-sm" style={{ marginBottom: 18 }}>
              <span className="eyebrow">System status</span>
              <span className={`status ${overall}`} style={{ fontSize: 12.5 }}><span className="dot" /> Live</span>
            </div>
            <h1 className="display" style={{ fontSize: "clamp(38px, 5vw, 60px)" }}>
              {headline.a}<br />
              <span style={{ color: headline.color }}>{headline.b}.</span>
            </h1>
            <p className="muted" style={{ fontSize: 16, lineHeight: 1.6, marginTop: 18, maxWidth: 460 }}>
              {counts.down + counts.warn === 0
                ? "Every product is verified against the current Roblox build and running clean."
                : `${counts.ok} of ${total} services are fully operational. We pause sales the moment a product goes down.`}
            </p>
            <div className="row gap" style={{ marginTop: 26 }}>
              <button className="btn btn-ghost" onClick={refresh}>
                <span style={{ display: "inline-flex", transition: "transform 0.6s var(--ease)", transform: spinning ? "rotate(360deg)" : "none" }}>
                  <Icon name="refresh" size={15} />
                </span>
                Refresh
              </button>
              <button className="btn btn-outline" onClick={() => go("shop")}>
                <Icon name="bolt" size={15} /> Subscribe to updates
              </button>
            </div>
          </div>

          {/* right — live monitor terminal */}
          <div className="fade-up">
            <MonitorPanel robloxVersion={robloxVersion} counts={counts} total={total} avgUptime={avgUptime} lastUpdate={lastUpdate} />
          </div>
        </div>
      </section>

      {/* ============ SERVICES LIST ============ */}
      <section className="container" style={{ marginBottom: 72 }}>
        <Reveal className="row between" style={{ marginBottom: 18, alignItems: "flex-end", flexWrap: "wrap", gap: 14, display: "flex" }}>
          <div>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Components</div>
            <h2 className="display" style={{ fontSize: 26 }}>Every product, in real time</h2>
          </div>
          <div className="row" style={{ gap: 4, padding: 4, background: "var(--surface)", border: "1px solid var(--border-soft)", borderRadius: "var(--r-sm)" }}>
            <button className={`seg-btn ${filter === "all" ? "on" : ""}`} onClick={() => setFilter("all")}>All {total}</button>
            <button className={`seg-btn ${filter === "issues" ? "on" : ""}`} onClick={() => setFilter("issues")}>Issues {counts.warn + counts.down}</button>
          </div>
        </Reveal>

        <div className="card" style={{ overflow: "hidden", padding: 0 }}>
          {/* column header */}
          <div style={{ display: "grid", gridTemplateColumns: "minmax(150px, 1.5fr) minmax(140px, 2fr) 78px 96px 30px", gap: 18, padding: "12px 20px", borderBottom: "1px solid var(--border)", background: "oklch(0.16 0.007 274)" }}>
            <span className="eyebrow" style={{ fontSize: 10 }}>Service</span>
            <span className="eyebrow svc-bars" style={{ fontSize: 10 }}>90-day history</span>
            <span className="eyebrow" style={{ fontSize: 10, textAlign: "right" }}>Uptime</span>
            <span className="eyebrow" style={{ fontSize: 10, textAlign: "right" }}>Version</span>
            <span />
          </div>

          {sections.map((item, i) =>
            item.type === "head" ? (
              <div key={`h-${i}`} className="row gap-sm" style={{ padding: "10px 20px", background: "oklch(0.155 0.007 274)", borderBottom: "1px solid var(--border-soft)" }}>
                <span style={{ width: 7, height: 7, borderRadius: 50, background: STATUS_META[item.status].color }} />
                <span className="eyebrow" style={{ fontSize: 10, color: STATUS_META[item.status].color }}>{STATUS_META[item.status].sect}</span>
                <span className="mono faint" style={{ fontSize: 10.5 }}>· {visible.filter((v) => v.st.status === item.status).length}</span>
              </div>
            ) : (
              <ServiceRow
                key={item.s.p.id}
                p={item.s.p}
                st={item.s.st}
                history={item.s.history}
                expanded={expanded === item.s.p.id}
                onToggle={() => setExpanded(expanded === item.s.p.id ? null : item.s.p.id)}
              />
            )
          )}
        </div>
      </section>

      {/* ============ INCIDENT TIMELINE ============ */}
      <section className="container" style={{ marginBottom: 80 }}>
        <div style={{ display: "grid", gridTemplateColumns: "0.8fr 1.2fr", gap: 48 }}>
          <Reveal>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Incident history</div>
            <h2 className="display" style={{ fontSize: 26 }}>Recent activity</h2>
            <p className="muted" style={{ fontSize: 14, lineHeight: 1.6, marginTop: 14, maxWidth: 280 }}>
              Every patch, outage and recovery — logged as it happens. We aim to post the first update within minutes of detection.
            </p>
            <div className="card" style={{ padding: 16, marginTop: 20 }}>
              <div className="row between">
                <span className="faint" style={{ fontSize: 12.5 }}>Avg. time to first update</span>
                <span className="mono" style={{ fontSize: 14, fontWeight: 600, color: "var(--accent-hi)" }}>4m 12s</span>
              </div>
              <hr className="hr" style={{ margin: "12px 0" }} />
              <div className="row between">
                <span className="faint" style={{ fontSize: 12.5 }}>Incidents · last 30 days</span>
                <span className="mono" style={{ fontSize: 14, fontWeight: 600 }}>{INCIDENTS.length}</span>
              </div>
            </div>
          </Reveal>

          <Timeline incidents={INCIDENTS} />
        </div>
      </section>

      {/* ============ FOOTER CTA ============ */}
      <section className="container" style={{ paddingBottom: 80 }}>
        <Reveal>
        <div className="card surface-grad" style={{ padding: "36px 40px", position: "relative", overflow: "hidden" }}>
          <div className="glow-violet" style={{ width: 360, height: 240, bottom: -120, right: -40, opacity: 0.35 }} />
          <div className="row between" style={{ position: "relative", flexWrap: "wrap", gap: 20 }}>
            <div style={{ maxWidth: 440 }}>
              <h3 className="display" style={{ fontSize: 22, marginBottom: 10 }}>Down when you needed it up?</h3>
              <p className="muted" style={{ fontSize: 14, lineHeight: 1.6 }}>
                Time lost to an outage is credited back automatically. Ping the Discord and our team will sort it in minutes.
              </p>
            </div>
            <div className="row gap" style={{ flexShrink: 0 }}>
              <a href="https://discord.gg/your-invite-code" target="_blank" rel="noopener noreferrer" className="btn btn-accent">
                <Icon name="headset" size={15} /> Join Discord
              </a>
              <button className="btn btn-ghost" onClick={() => go("shop")}>
                <Icon name="search" size={15} /> Help center
              </button>
            </div>
          </div>
        </div>
        </Reveal>
      </section>
    </div>
  );
}

Object.assign(window, { Status });
