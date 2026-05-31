import React from 'react';

/* CheapKeyz — shared components */
const { useState, useEffect, useRef } = React;

/* ----------------------------------------------------------------
   Scroll-reveal system (shared across all pages)
   - Animations only play for a VISIBLE tab. If the document is hidden
     at mount (background tab / capture tools) or the user prefers reduced
     motion, content renders in its final state immediately — never trapped
     invisible. Mirrors the house "transform-only when paused" guarantee.
---------------------------------------------------------------- */
function prefersStill() {
  try {
    return document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {
    return false;
  }
}

function useInView({ threshold = 0.15, rootMargin = "0px 0px -8% 0px", once = true } = {}) {
  const ref = useRef(null);
  // st.r = revealed (show final state); st.i = instant (skip transition — robust
  // when the iframe isn't composited, where a running transition would freeze).
  const [st, setSt] = useState(() => (prefersStill() ? { r: true, i: true } : { r: false, i: false }));
  useEffect(() => {
    if (prefersStill()) { setSt({ r: true, i: true }); return; }
    const el = ref.current;
    if (!el) return;
    const root = document.querySelector("#scrollroot") || null;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) { setSt({ r: true, i: false }); if (once) io.disconnect(); }
        else if (!once) setSt({ r: false, i: false });
      },
      { root, threshold, rootMargin }
    );
    io.observe(el);
    // safety net: if the observer never fires (off-screen / non-composited
    // iframe), force the final state with NO transition so it can't freeze.
    const t = setTimeout(() => setSt((s) => (s.r ? s : { r: true, i: true })), 1100);
    return () => { io.disconnect(); clearTimeout(t); };
  }, []);
  return [ref, st.r, st.i];
}

/* generic reveal wrapper — fade + lift (+ optional slide / scale / blur) */
function Reveal({ children, y = 26, x = 0, scale = 1, blur = 0, delay = 0, dur = 0.7, once = true, threshold = 0.15, className = "", style = {} }) {
  const [ref, revealed, instant] = useInView({ threshold, once });
  const hidden = `translate(${x}px, ${y}px)${scale !== 1 ? ` scale(${scale})` : ""}`;
  return (
    <div
      ref={ref}
      className={className}
      style={{
        ...style,
        opacity: revealed ? 1 : 0,
        transform: revealed ? "none" : hidden,
        filter: blur && !revealed ? `blur(${blur}px)` : "none",
        transition: instant
          ? "none"
          : `opacity ${dur}s var(--ease) ${delay}ms, transform ${dur}s var(--ease) ${delay}ms, filter ${dur}s var(--ease) ${delay}ms`,
        willChange: "opacity, transform",
      }}
    >
      {children}
    </div>
  );
}

/* stagger helper: wraps each child in a Reveal with an incrementing delay.
   `as` controls the wrapper element so it can be a grid/flex container. */
function RevealStagger({ children, step = 70, base = 0, y = 22, className = "", style = {}, childStyle = {} }) {
  const kids = React.Children.toArray(children);
  return (
    <div className={className} style={style}>
      {kids.map((c, i) => (
        <Reveal key={i} y={y} delay={base + i * step} style={childStyle}>
          {c}
        </Reveal>
      ))}
    </div>
  );
}

/* ----------------------------------------------------------------
   Icons
---------------------------------------------------------------- */
function Icon({ name, size = 18, stroke = 1.6, ...rest }) {
  const paths = {
    cart: <><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M2.5 3h2.2l2 12.2a1.6 1.6 0 0 0 1.6 1.3h8.7a1.6 1.6 0 0 0 1.6-1.3L20 7H6" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
    star: <path d="M12 3.2l2.5 5.3 5.8.8-4.2 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.2-4 5.8-.8z" />,
    check: <path d="M4 12.5 9 17.5 20 6.5" />,
    arrow: <><path d="M4 12h15" /><path d="m13 5 7 7-7 7" /></>,
    arrowUR: <><path d="M7 17 17 7" /><path d="M8 7h9v9" /></>,
    chevron: <path d="m6 9 6 6 6-6" />,
    chevronR: <path d="m9 6 6 6-6 6" />,
    shield: <path d="M12 3 5 6v5c0 4.3 2.9 7.9 7 9 4.1-1.1 7-4.7 7-9V6z" />,
    bolt: <path d="M13 2 4 14h6l-1 8 9-12h-6z" />,
    user: <><circle cx="12" cy="8" r="3.6" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
    plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
    minus: <path d="M5 12h14" />,
    filter: <path d="M3 5h18M6 12h12M10 19h4" />,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
    download: <><path d="M12 3v12" /><path d="m7 11 5 4 5-4" /><path d="M5 20h14" /></>,
    key: <><circle cx="8" cy="12" r="4.5" /><path d="M12 12h9M18 12v4M21 12v3" /></>,
    refresh: <><path d="M20 11a8 8 0 0 0-14-4M4 5v3h3" /><path d="M4 13a8 8 0 0 0 14 4M20 19v-3h-3" /></>,
    copy: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></>,
    headset: <><path d="M4 13v-1a8 8 0 0 1 16 0v1" /><path d="M4 13h2.5v5H5a1 1 0 0 1-1-1zM20 13h-2.5v5H19a1 1 0 0 0 1-1zM17.5 18a4 4 0 0 1-4 3H12" /></>,
    sparkle: <path d="M12 2c.5 4.5 1.5 5.5 6 6-4.5.5-5.5 1.5-6 6-.5-4.5-1.5-5.5-6-6 4.5-.5 5.5-1.5 6-6z" />,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5z" /><path d="m3 13 9 5 9-5" /></>,
    logout: <><path d="M14 4h-6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6" /><path d="M16 12h6m0 0-3-3m3 3-3 3" /></>,
    wallet: <><rect x="3" y="6" width="18" height="13" rx="2.5" /><path d="M3 10h18M16 14h2" /></>,
    history: <><path d="M3 12a9 9 0 1 0 3-6.7M3 4v3h3" /><path d="M12 8v4l3 2" /></>,
    gauge: <><path d="M5 18a8 8 0 1 1 14 0" /><path d="M12 14l4-4" /></>
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" {...rest}>
      {paths[name]}
    </svg>);

}

/* ----------------------------------------------------------------
   Brand mark — twin "C" + sparkle, drawn as crisp vector
---------------------------------------------------------------- */
function LogoMark({ size = 30 }) {
  return (
    <svg width={size * (52 / 44)} height={size} viewBox="0 0 52 44" fill="none" aria-label="CheapKeyz">
      <defs>
        <linearGradient id="lg-cheapkeyz" x1="6" y1="6" x2="30" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="oklch(0.78 0.005 274)" />
          <stop offset="1" stopColor="oklch(0.40 0.006 274)" />
        </linearGradient>
      </defs>
      {/* Combined mark */}
      <g>
        {/* Left gradient C */}
        <path d="M 17 9 A 13 13 0 0 0 17 35 A 13 13 0 0 0 4 22" stroke="url(#lg-cheapkeyz)" strokeWidth="7.6" strokeLinecap="round" fill="none" />
        {/* Right white C with sparkle */}
        <path d="M 33 9 A 13 13 0 0 0 33 35 A 13 13 0 0 0 20 22" stroke="white" strokeWidth="7.6" strokeLinecap="round" fill="none" />
        {/* Sparkle inside */}
        <path d="M 30 14.5 Q 30.6 21.4 37.5 22 Q 30.6 22.6 30 29.5 Q 29.4 22.6 22.5 22 Q 29.4 21.4 30 14.5 Z" fill="white" />
      </g>
    </svg>
  );
}
function Logo({ size = 30, word = true, onClick }) {
  return (
    <div className="brandmark" onClick={onClick} style={{ cursor: onClick ? "pointer" : "default" }}>
      <LogoMark size={size} />
      {word && <span className="brand-word"><b>Cheap</b><span>Keyz</span></span>}
    </div>);

}

/* decorative sparkle dot */
function Sparkle({ size = 16, color = "var(--text-3)", style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} style={style}>
      <path d="M12 1c.7 6.4 2.6 8.3 9 9-6.4.7-8.3 2.6-9 9-.7-6.4-2.6-8.3-9-9 6.4-.7 8.3-2.6 9-9z" />
    </svg>);

}

/* ----------------------------------------------------------------
   Small UI atoms
---------------------------------------------------------------- */
function Stars({ value, size = 13 }) {
  return (
    <span className="row" style={{ gap: 2, color: "var(--text-2)" }}>
      <Icon name="star" size={size} stroke={0} fill="var(--warn)" style={{ color: "var(--warn)" }} />
      <span className="mono" style={{ fontSize: 12.5, color: "var(--text-2)" }}>{value.toFixed(1)}</span>
    </span>);

}

function StatusBadge({ status, label }) {
  const cls = status === "ok" ? "ok" : status === "warn" ? "warn" : "down";
  return (
    <span className={`status ${cls}`}><span className="dot" />{label}</span>);

}

function Price({ value, from, size = 28 }) {
  return (
    <span className="row" style={{ alignItems: "baseline", gap: 6 }}>
      {from && <span className="mono faint" style={{ fontSize: 11.5 }}>FROM</span>}
      <span className="mono" style={{ fontSize: size, fontWeight: 600, letterSpacing: "-0.02em", color: "var(--text)" }}>
        ${value.toFixed(2)}
      </span>
    </span>);

}

/* ----------------------------------------------------------------
   Product card
---------------------------------------------------------------- */
function ProductCard({ p, onOpen, onAdd, index = 0 }) {
  const [hover, setHover] = useState(false);
  return (
    <div
      className="card surface-grad fade-up"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => onOpen(p)}
      style={{
        padding: 0, overflow: "hidden", cursor: "pointer",
        transform: hover ? "translateY(-3px)" : "none",
        borderColor: hover ? "var(--border-strong)" : "var(--border-soft)",
        boxShadow: hover ? "var(--sh)" : "none",
        display: "flex", flexDirection: "column", height: "100%"
      }}>
      
      {/* header band */}
      <div className="texture-dots" style={{
        height: 116, position: "relative", borderBottom: "1px solid var(--border-soft)",
        background: "radial-gradient(110% 120% at 80% -10%, var(--accent-soft) 0%, transparent 55%), oklch(0.16 0.007 274)",
        display: "flex", alignItems: "center", justifyContent: "center"
      }}>
        <span className="badge" style={{ position: "absolute", top: 12, left: 12 }}>{p.tier}</span>
        <span style={{ position: "absolute", top: 12, right: 12 }}><Stars value={p.rating} /></span>
        <div style={{
          width: 54, height: 54, borderRadius: 14, display: "grid", placeItems: "center",
          background: "oklch(0.13 0.006 274)", border: "1px solid var(--border)",
          boxShadow: "0 6px 18px -8px oklch(0 0 0 / 0.6)",
          transform: hover ? "scale(1.06) rotate(-3deg)" : "none", transition: "transform 0.25s var(--ease)"
        }}>
          <LogoMark size={26} />
        </div>
      </div>

      {/* body */}
      <div style={{ padding: "16px 16px 18px", display: "flex", flexDirection: "column", gap: 12, flex: 1 }}>
        <div className="row between" style={{ alignItems: "flex-start" }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: 16.5, letterSpacing: "-0.02em" }}>{p.name}</div>
            <StatusBadge status={p.status} label={p.statusLabel} />
          </div>
        </div>
        <p className="muted" style={{ fontSize: 13, lineHeight: 1.5, margin: 0,
          display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", minHeight: 38 }}>
          {p.tagline}
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 2 }}>
          <span className="spec-pill"><Icon name="layers" size={12} />{p.platform.join(" · ")}</span>
          <span className="spec-pill"><Icon name="gauge" size={12} />{p.arch}</span>
        </div>

        <hr className="hr" style={{ marginTop: "auto" }} />

        <div className="row between">
          <Price value={p.from} from size={20} />
          <button className="btn btn-accent btn-sm" onClick={(e) => {e.stopPropagation();onOpen(p);}}>
            View <Icon name="chevronR" size={15} />
          </button>
        </div>
      </div>
    </div>);

}

/* ----------------------------------------------------------------
   Navigation
---------------------------------------------------------------- */
function Nav({ route, go, online }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const el = document.querySelector("#scrollroot") || window;
    const onScroll = () => setScrolled((el.scrollTop || window.scrollY || 0) > 8);
    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, []);
  const links = [
  { id: "home", label: "Home" },
  { id: "shop", label: "Shop" },
  { id: "status", label: "Status" },
  { id: "account", label: "Account" }];

  return (
    <header style={{
      position: "sticky", top: 0, zIndex: 50,
      borderBottom: `1px solid ${scrolled ? "var(--border)" : "transparent"}`,
      background: scrolled ? "oklch(0.135 0.006 274 / 0.82)" : "transparent",
      backdropFilter: scrolled ? "blur(14px)" : "none",
      transition: "all 0.25s var(--ease)"
    }}>
      <div className="container row between" style={{ height: 66 }}>
        <div className="row" style={{ gap: 30 }}>
          <Logo onClick={() => go("home")} />
          <nav className="row" style={{ gap: 4 }}>
            {links.map((l) =>
            <button key={l.id} onClick={() => go(l.id)}
            style={{
              padding: "7px 12px", borderRadius: "var(--r-xs)", fontSize: 13.5, fontWeight: 500,
              color: route === l.id ? "var(--text)" : "var(--text-3)",
              background: route === l.id ? "var(--surface-2)" : "transparent",
              transition: "all 0.15s var(--ease)"
            }}
            onMouseEnter={(e) => {if (route !== l.id) e.currentTarget.style.color = "var(--text)";}}
            onMouseLeave={(e) => {if (route !== l.id) e.currentTarget.style.color = "var(--text-3)";}}>
              {l.label}</button>
            )}
          </nav>
        </div>
        <div className="row" style={{ gap: 12 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => go("account")} style={{ width: 38, padding: 0 }}>
            <Icon name="user" size={17} />
          </button>
          <a href="https://discord.gg/your-invite-code" target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm" style={{ textDecoration: "none" }}>
            <Icon name="headset" size={16} /> Community
          </a>
        </div>
      </div>
    </header>);

}

/* ----------------------------------------------------------------
   Footer
---------------------------------------------------------------- */
function Footer({ go, openDashboard }) {
  const cols = [
  { h: "Products", items: ["Executors", "Key Systems", "Subscriptions", "Bundles"] },
  { h: "Company", items: ["About", "Reviews", "Status Page", "Discord"] },
  { h: "Support", items: ["Help Center"] },
  { h: "Legal", items: ["Terms of Service", "Privacy Policy"] }];

  return (
    <footer style={{ borderTop: "1px solid var(--border-soft)", marginTop: 40, background: "oklch(0.122 0.006 274)" }}>
      <div className="container" style={{ padding: "56px 28px 30px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1.6fr repeat(4, 1fr)", gap: 32 }}>
          <div>
            <Logo onClick={() => go("home")} />
            <p className="muted" style={{ fontSize: 13, lineHeight: 1.6, marginTop: 16, maxWidth: 260 }}>
              Premium Roblox executors and keys. Instant delivery, live status on every product, and support that actually replies.
            </p>
            <div className="row" style={{ gap: 8, marginTop: 18 }}>
              {window.CK.PAYMENTS.slice(0, 5).map((m) =>
              <span key={m} className="mono" style={{
                fontSize: 10.5, padding: "5px 9px", borderRadius: "var(--r-xs)",
                border: "1px solid var(--border-soft)", color: "var(--text-3)", background: "var(--surface)"
              }}>{m}</span>
              )}
            </div>
          </div>
          {cols.map((c) =>
          <div key={c.h}>
              <div className="eyebrow" style={{ marginBottom: 14 }}>{c.h}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {c.items.map((it) =>
              <a key={it} onClick={() => {
                if (it === "Terms of Service") go("tos");else
                if (it === "Privacy Policy") go("privacy");else
                go("shop");
              }} style={{ fontSize: 13.5, color: "var(--text-3)", cursor: "pointer", transition: "color 0.15s" }}
              onMouseEnter={(e) => e.currentTarget.style.color = "var(--text)"}
              onMouseLeave={(e) => e.currentTarget.style.color = "var(--text-3)"}>{it}</a>
              )}
              </div>
            </div>
          )}
        </div>
        <hr className="hr" style={{ margin: "40px 0 22px" }} />
        <div className="row between" style={{ flexWrap: "wrap", gap: 14 }}>
          <span className="mono" style={{ fontSize: 12, color: "var(--text-4)" }}>© 2026 CheapKeyz. All rights reserved.</span>
          <div className="row" style={{ gap: 8, alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 10.5, color: "var(--text-4)", letterSpacing: "0.08em", textTransform: "uppercase", marginRight: 4 }}>Debug</span>
            <button className="dbg-btn" onClick={() => go("notfound")}>404 Page</button>
            <button className="dbg-btn" onClick={() => go("maintenance")}>Maintenance</button>
            <button className="dbg-btn dbg-btn-accent" onClick={() => openDashboard && openDashboard()}>Dashboard</button>
          </div>
        </div>
        <style>{`
          .dbg-btn { font-family: var(--mono); font-size: 11px; padding: 6px 11px; border-radius: var(--r-xs); border: 1px dashed var(--border); background: var(--surface); color: var(--text-3); cursor: pointer; transition: all 0.15s var(--ease); }
          .dbg-btn:hover { color: var(--text); border-color: var(--border-strong); background: var(--surface-2); }
          .dbg-btn-accent { border-style: solid; border-color: var(--accent-line); color: var(--accent-hi); background: var(--accent-soft); }
          .dbg-btn-accent:hover { color: #fff; background: var(--accent); border-color: var(--accent); }
        `}</style>
      </div>
    </footer>);

}

Object.assign(window, { Icon, LogoMark, Logo, Sparkle, Stars, StatusBadge, Price, ProductCard, Nav, Footer, prefersStill, useInView, Reveal, RevealStagger });
