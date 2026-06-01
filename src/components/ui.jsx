import React from 'react';
import {
  ShoppingCart, Search, Star, Check, ArrowRight, ArrowUpRight, ChevronDown, ChevronRight,
  Shield, Zap, User, Plus, Minus, ListFilter, LayoutGrid, Clock, Download, KeyRound,
  RefreshCw, Copy, Headphones, Sparkles, Layers, LogOut, Wallet, History, Gauge,
} from 'lucide-react';

/* CheapKeyz - shared components */
const { useState, useEffect, useRef } = React;

/* ----------------------------------------------------------------
   Scroll-reveal system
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
    const t = setTimeout(() => setSt((s) => (s.r ? s : { r: true, i: true })), 1100);
    return () => { io.disconnect(); clearTimeout(t); };
  }, []);
  return [ref, st.r, st.i];
}

function Reveal({ children, y = 26, x = 0, scale = 1, blur = 0, delay = 0, dur = 0.7, once = true, threshold = 0.15, className = "", style = {} }) {
  const [ref, revealed, instant] = useInView({ threshold, once });
  const hidden = `translate(${x}px, ${y}px)${scale !== 1 ? ` scale(${scale})` : ""}`;
  return (
    <div
      ref={ref}
      className={`ck-reveal ${className}`.trim()}
      style={{
        ...style,
        opacity: revealed ? 1 : 0,
        transform: revealed ? "none" : hidden,
        filter: blur && !revealed ? `blur(${blur}px)` : "none",
        transition: instant
          ? "none"
          : `opacity calc(${dur}s / var(--ck-animation-speed, 1)) var(--ease) calc(${delay}ms / var(--ck-animation-speed, 1)), transform calc(${dur}s / var(--ck-animation-speed, 1)) var(--ease) calc(${delay}ms / var(--ck-animation-speed, 1)), filter calc(${dur}s / var(--ck-animation-speed, 1)) var(--ease) calc(${delay}ms / var(--ck-animation-speed, 1))`,
        willChange: "opacity, transform",
      }}
    >
      {children}
    </div>
  );
}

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
   Icons — lucide-react, exposed through the project's stable `name` API
   so every existing <Icon name="..."/> keeps working. Discord is kept
   inline (lucide dropped brand icons); everything else is real lucide.
---------------------------------------------------------------- */
const LUCIDE_ICONS = {
  cart: ShoppingCart, search: Search, star: Star, check: Check,
  arrow: ArrowRight, arrowUR: ArrowUpRight, chevron: ChevronDown, chevronR: ChevronRight,
  shield: Shield, bolt: Zap, user: User, plus: Plus, minus: Minus,
  filter: ListFilter, grid: LayoutGrid, clock: Clock, download: Download,
  key: KeyRound, refresh: RefreshCw, copy: Copy, headset: Headphones,
  sparkle: Sparkles, layers: Layers, logout: LogOut, wallet: Wallet,
  history: History, gauge: Gauge,
};

function Icon({ name, size = 18, stroke = 1.8, style, ...rest }) {
  // inline-block + vertical-align:middle keeps icons optically centered next to
  // text everywhere — fixing the baseline drift the old inline <svg> icons had.
  const baseStyle = { display: "inline-block", verticalAlign: "middle", flexShrink: 0, ...style };
  if (name === "discord") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={baseStyle} {...rest}>
        <path d="M20.317 4.37a19.8 19.8 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057c.002.022.015.043.031.054a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z" />
      </svg>
    );
  }
  const Glyph = LUCIDE_ICONS[name];
  if (!Glyph) return null;
  return <Glyph size={size} strokeWidth={stroke} style={baseStyle} {...rest} />;
}

/* ----------------------------------------------------------------
   Brand mark — renders /public/logo.png. Swap that file to rebrand.
---------------------------------------------------------------- */
const LOGO_SRC = "/logo.png";

function LogoMark({ size = 30 }) {
  return (
    <img src={LOGO_SRC} alt="CheapKeyz" width={size} height={size}
      style={{ display: "block", objectFit: "contain", borderRadius: "var(--r-xs)", flexShrink: 0 }} />
  );
}

function Logo({ size = 30, word = true, onClick }) {
  return (
    <div className="brandmark" onClick={onClick} style={{ cursor: onClick ? "pointer" : "default" }}>
      <LogoMark size={size} />
      {word && <span className="brand-word"><b>Cheap</b><span>Keyz</span></span>}
    </div>
  );
}

function Sparkle({ size = 16, color = "var(--text-3)", style }) {
  return <Sparkles size={size} color={color} fill={color} style={{ display: "inline-block", verticalAlign: "middle", ...style }} />;
}

/* ----------------------------------------------------------------
   Small UI atoms
---------------------------------------------------------------- */
function Stars({ value, size = 13 }) {
  return (
    <span className="row" style={{ gap: 2, color: "var(--text-2)" }}>
      <Icon name="star" size={size} stroke={0} fill="var(--warn)" style={{ color: "var(--warn)" }} />
      <span className="mono" style={{ fontSize: 12.5, color: "var(--text-2)" }}>{value.toFixed(1)}</span>
    </span>
  );
}

function StatusBadge({ status, label }) {
  const cls = status === "ok" ? "ok" : status === "warn" ? "warn" : "down";
  return <span className={`status ${cls}`}><span className="dot" />{label}</span>;
}

function Price({ value, from, size = 28 }) {
  return (
    <span className="row" style={{ alignItems: "baseline", gap: 6 }}>
      {from && <span className="mono faint" style={{ fontSize: 11.5 }}>FROM</span>}
      <span className="mono" style={{ fontSize: size, fontWeight: 600, letterSpacing: "-0.02em", color: "var(--text)" }}>
        ${value.toFixed(2)}
      </span>
    </span>
  );
}

/* ----------------------------------------------------------------
   Product card - premium header gradient + hover depth
---------------------------------------------------------------- */
function ProductCard({ p, onOpen, onAdd, index = 0 }) {
  const [hover, setHover] = useState(false);
  return (
    <div
      className="card"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => onOpen(p)}
      style={{
        padding: 0, overflow: "hidden", cursor: "pointer",
        transform: hover ? "translateY(var(--ck-card-lift, -4px))" : "none",
        borderColor: hover ? "var(--border)" : "var(--border-soft)",
        boxShadow: hover ? "var(--sh)" : "var(--sh-sm)",
        display: "flex", flexDirection: "column", height: "100%",
        transition: "transform 0.22s var(--ease), border-color 0.18s var(--ease), box-shadow 0.22s var(--ease)",
      }}>

      {/* header band — product image (cover) when set, else generated visual */}
      <div style={{
        height: 122, position: "relative", borderBottom: "1px solid var(--border-soft)",
        background: hover
          ? `radial-gradient(70% 100% at 50% -10%, var(--accent-soft) 0%, transparent 65%),
             radial-gradient(90% 90% at 80% 110%, oklch(0.62 0.12 230 / 0.1) 0%, transparent 55%),
             oklch(0.155 0.007 274)`
          : `radial-gradient(50% 80% at 50% -10%, var(--accent-soft) 0%, transparent 65%),
             oklch(0.148 0.006 274)`,
        display: "flex", alignItems: "center", justifyContent: "center",
        overflow: "hidden",
        transition: "background 0.3s var(--ease)",
      }}>
        {p.imageUrl ? (
          <>
            <img src={p.imageUrl} alt={p.name} referrerPolicy="no-referrer" loading="lazy" style={{
              position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover",
              transform: hover ? "scale(1.05)" : "none", transition: "transform 0.3s var(--ease)",
            }} />
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, oklch(0 0 0 / 0.34) 0%, transparent 38%, transparent 72%, oklch(0 0 0 / 0.22) 100%)" }} />
          </>
        ) : (
          <>
            <div style={{
              position: "absolute", inset: 0,
              backgroundImage: "radial-gradient(oklch(1 0 0 / 0.035) 1px, transparent 1px)",
              backgroundSize: "18px 18px",
              opacity: hover ? 1 : 0.5,
              transition: "opacity 0.3s var(--ease)",
            }} />
            <div style={{
              width: 54, height: 54, borderRadius: 16, display: "grid", placeItems: "center",
              background: "radial-gradient(circle at 35% 30%, oklch(0.19 0.008 274), oklch(0.12 0.006 274))",
              border: "1px solid oklch(0.28 0.009 274 / 0.7)",
              boxShadow: hover
                ? "0 0 0 1px var(--accent-line), 0 6px 22px -8px oklch(0 0 0 / 0.7)"
                : "0 4px 14px -6px oklch(0 0 0 / 0.6)",
              transform: hover ? "scale(1.07) rotate(-2deg)" : "none",
              transition: "transform 0.28s var(--ease), box-shadow 0.28s var(--ease)",
              position: "relative", zIndex: 1,
            }}>
              <LogoMark size={26} />
            </div>
          </>
        )}

        <span className="badge" style={{ position: "absolute", top: 12, left: 12, zIndex: 2 }}>{p.tier}</span>
        <span style={{ position: "absolute", top: 13, right: 12, zIndex: 2 }}><Stars value={p.rating} /></span>
      </div>

      {/* body */}
      <div style={{ padding: "16px 18px 18px", display: "flex", flexDirection: "column", gap: 11, flex: 1 }}>
        <div>
          <div style={{ fontWeight: 650, fontSize: 16, letterSpacing: "-0.025em", marginBottom: 5 }}>{p.name}</div>
          <StatusBadge status={p.status} label={p.statusLabel} />
        </div>

        <p className="muted" style={{
          fontSize: 13, lineHeight: 1.52, margin: 0,
          display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", minHeight: 38
        }}>
          {p.tagline}
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 2 }}>
          <span className="spec-pill"><Icon name="layers" size={12} />{p.platform.join(" · ")}</span>
          <span className="spec-pill"><Icon name="gauge" size={12} />{p.arch}</span>
        </div>

        <hr className="hr" style={{ marginTop: "auto" }} />

        <div className="row between">
          <Price value={p.from} from size={20} />
          <button className="btn btn-accent btn-sm" onClick={(e) => { e.stopPropagation(); onOpen(p); }}>
            View <Icon name="chevronR" size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------
   Navigation - proper anchor tags, path-based active state
---------------------------------------------------------------- */
function Nav({ path, go }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const el = document.querySelector("#scrollroot") || window;
    const onScroll = () => setScrolled((el.scrollTop || window.scrollY || 0) > 10);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { id: "home", label: "Home", href: "/" },
    { id: "shop", label: "Shop", href: "/shop" },
    { id: "status", label: "Status", href: "/status" },
    { id: "account", label: "Account", href: "/account" },
  ];

  const isActive = (href) => path === href;

  return (
    <header style={{
      position: "sticky", top: 0, zIndex: 50,
      borderBottom: `1px solid ${scrolled ? "var(--border-soft)" : "transparent"}`,
      background: scrolled ? "var(--ck-nav-bg, oklch(0.135 0.006 274 / 0.85))" : "transparent",
      backdropFilter: scrolled ? "var(--ck-nav-blur, blur(18px))" : "none",
      WebkitBackdropFilter: scrolled ? "var(--ck-nav-blur, blur(18px))" : "none",
      transition: "background 0.3s var(--ease), border-color 0.3s var(--ease), backdrop-filter 0.3s var(--ease)",
    }}>
      <div className="container row between" style={{ height: 68 }}>
        <div className="row" style={{ gap: 28 }}>
          <Logo onClick={() => go("home")} />
          <nav className="row" style={{ gap: 2 }}>
            {links.map((l) => {
              const active = isActive(l.href);
              return (
                <a
                  key={l.id}
                  href={l.href}
                  onClick={(e) => { e.preventDefault(); go(l.id); }}
                  style={{
                    position: "relative",
                    display: "inline-flex",
                    alignItems: "center",
                    padding: "8px 13px",
                    borderRadius: "var(--r-sm)",
                    fontSize: 13.5,
                    fontWeight: active ? 600 : 500,
                    color: active ? "var(--text)" : "var(--text-3)",
                    background: active ? "oklch(1 0 0 / 0.06)" : "transparent",
                    textDecoration: "none",
                    transition: "color 0.15s var(--ease), background 0.15s var(--ease)",
                  }}
                  onMouseEnter={(e) => { if (!active) e.currentTarget.style.color = "var(--text-2)"; }}
                  onMouseLeave={(e) => { if (!active) e.currentTarget.style.color = "var(--text-3)"; }}
                >
                  {l.label}
                  {active && (
                    <span style={{
                      position: "absolute",
                      bottom: 3,
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: 18,
                      height: 2,
                      borderRadius: 2,
                      background: "var(--accent)",
                      boxShadow: "0 0 6px var(--accent-glow)",
                    }} />
                  )}
                </a>
              );
            })}
          </nav>
        </div>

        <div className="row" style={{ gap: 8 }}>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => go("account")}
            style={{ width: 38, padding: 0, flexShrink: 0 }}
            title="Account"
          >
            <Icon name="user" size={17} />
          </button>
          <a
            href="https://discord.gg/cheapkeyz"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-sm"
            style={{ textDecoration: "none" }}
          >
            <Icon name="headset" size={15} /> Support
          </a>
        </div>
      </div>
    </header>
  );
}

/* ----------------------------------------------------------------
   Footer
---------------------------------------------------------------- */
function Footer({ go, openDashboard }) {
  const cols = [
    { h: "Products", items: [
      { label: "Executors", action: () => go("shop") },
      { label: "Key Systems", action: () => go("shop") },
      { label: "Subscriptions", action: () => go("shop") },
      { label: "Bundles", action: () => go("shop") },
    ]},
    { h: "Company", items: [
      { label: "Status Page", action: () => go("status") },
      { label: "Discord", href: "https://discord.gg/cheapkeyz" },
    ]},
    { h: "Support", items: [
      { label: "Help Center", href: "https://discord.gg/cheapkeyz" },
    ]},
    { h: "Legal", items: [
      { label: "Terms of Service", action: () => go("tos") },
      { label: "Privacy Policy", action: () => go("privacy") },
    ]},
  ];

  const linkStyle = {
    fontSize: 13.5, color: "var(--text-3)", cursor: "pointer",
    transition: "color 0.15s var(--ease)", textDecoration: "none",
    background: "none", border: "none", fontFamily: "inherit", padding: 0,
    display: "block",
  };

  return (
    <footer style={{ borderTop: "1px solid var(--border-soft)", marginTop: 40, background: "var(--ck-footer-bg, oklch(0.12 0.006 274))" }}>
      <div className="container" style={{ padding: "56px 28px 32px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1.7fr repeat(4, 1fr)", gap: 32 }}>
          <div>
            <Logo onClick={() => go("home")} />
            <p className="muted" style={{ fontSize: 13, lineHeight: 1.65, marginTop: 16, maxWidth: 260 }}>
              Premium Roblox executors and keys. Instant delivery, live status on every product, and support that actually replies.
            </p>
            <div className="row" style={{ gap: 6, marginTop: 18, flexWrap: "wrap" }}>
              {(window.CK?.PAYMENTS || []).slice(0, 5).map((m) =>
                <span key={m} className="mono" style={{
                  fontSize: 10.5, padding: "4px 9px", borderRadius: "var(--r-xs)",
                  border: "1px solid var(--border-soft)", color: "var(--text-3)", background: "var(--surface)"
                }}>{m}</span>
              )}
            </div>
          </div>

          {cols.map((c) => (
            <div key={c.h}>
              <div className="eyebrow" style={{ marginBottom: 14 }}>{c.h}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {c.items.map((it) =>
                  it.href ? (
                    <a
                      key={it.label}
                      href={it.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={linkStyle}
                      onMouseEnter={(e) => e.currentTarget.style.color = "var(--text)"}
                      onMouseLeave={(e) => e.currentTarget.style.color = "var(--text-3)"}
                    >{it.label}</a>
                  ) : (
                    <button
                      key={it.label}
                      onClick={it.action}
                      style={{ ...linkStyle, textAlign: "left" }}
                      onMouseEnter={(e) => e.currentTarget.style.color = "var(--text)"}
                      onMouseLeave={(e) => e.currentTarget.style.color = "var(--text-3)"}
                    >{it.label}</button>
                  )
                )}
              </div>
            </div>
          ))}
        </div>

        <hr className="hr" style={{ margin: "44px 0 22px" }} />

        <div className="row between" style={{ flexWrap: "wrap", gap: 14 }}>
          <span className="mono" style={{ fontSize: 11.5, color: "var(--text-4)" }}>
            © 2026 CheapKeyz. All rights reserved.
          </span>
          <div className="row" style={{ gap: 6, alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 10, color: "var(--text-4)", letterSpacing: "0.1em", textTransform: "uppercase", marginRight: 2 }}>Dev</span>
            <button className="dbg-btn" onClick={() => go("notfound")}>404</button>
            <button className="dbg-btn" onClick={() => go("maintenance")}>Maint.</button>
            {/* Dashboard link is shown only to signed-in admins — it's a private view. */}
            {window.CK?.IS_ADMIN && (
              <button className="dbg-btn dbg-btn-accent" onClick={() => openDashboard && openDashboard()}>Dashboard</button>
            )}
          </div>
        </div>

        <style>{`
          .dbg-btn { font-family: var(--mono); font-size: 10.5px; padding: 5px 10px; border-radius: var(--r-xs); border: 1px dashed var(--border-soft); background: transparent; color: var(--text-4); cursor: pointer; transition: all 0.15s var(--ease); }
          .dbg-btn:hover { color: var(--text-2); border-color: var(--border); }
          .dbg-btn-accent { border-style: solid; border-color: var(--accent-line); color: var(--accent-hi); background: var(--accent-soft); }
          .dbg-btn-accent:hover { color: #fff; background: var(--accent); border-color: var(--accent); }
        `}</style>
      </div>
    </footer>
  );
}

/* Auto-save status pill — shared by dashboard sections that save on change. */
function SaveIndicator({ state }) {
  if (!state || state === "idle") return null;
  if (state === "saving") {
    return <span className="status" style={{ color: "var(--text-3)" }}><span className="dot" style={{ background: "var(--text-3)", opacity: 0.6 }} />Saving…</span>;
  }
  if (state === "error") {
    return <span className="status" style={{ color: "var(--down)" }}><span className="dot" style={{ background: "var(--down)" }} />Save failed</span>;
  }
  return <span className="status ok"><span className="dot" />Saved</span>;
}

Object.assign(window, { Icon, LogoMark, Logo, Sparkle, Stars, StatusBadge, SaveIndicator, Price, ProductCard, Nav, Footer, prefersStill, useInView, Reveal, RevealStagger });
