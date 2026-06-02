import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, useNavigate, useLocation, useParams } from 'react-router-dom';
import { accountRouteMode, dashboardRouteMode, privateStoreRouteStatus } from "./auth-model.js";
import { supabase } from "../lib/supabase";

const APPEARANCE_EVENT = "cheapkeyz:appearance";
const CURRENCY_EVENT = "cheapkeyz:currency";
const NOISE_URI = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")";

function fallbackAppearance() {
  return {
    colors: {
      accent: "#0ea5e9", accentBright: "#7dd3fc", accentDim: "#0369a1",
      bg: "#0c1620", surface: "#13212e", surface2: "#1b2c3c", border: "#29465d",
      text: "#f5f5f7", textSecondary: "#b3b2bd", textTertiary: "#76757f",
      success: "#34d399", warning: "#fbbf24", danger: "#f87171",
    },
    typography: { fontFamily: "Geist, system-ui, sans-serif", headingSize: 40, bodySize: 15, letterSpacing: 0, lineHeight: 1.55, fontWeight: "400" },
    background: {
      type: "gradient", color1: "#0c1620", color2: "#0e3a5f", color3: "#0891b2",
      gradientAngle: 180, radialPos: "top", animatedSpeed: 12,
      imageUrl: "", imageBlur: 0, imageDim: 40,
      pattern: "none", patternColor: "#ffffff", patternSize: 22, patternOpacity: 0.05,
      vignette: false, vignetteStrength: 40,
    },
    effects: {
      glassNav: true, glowButtons: true, cardHoverLift: true, animations: true,
      grain: false, scanlines: false, vignette: false, cursorGlow: false,
      neonText: false, gradientBorders: false, shimmer: false, meshGlow: false,
      parallax: false, smoothScroll: true,
      animationSpeed: 1, glowIntensity: 50, shadowDepth: 50, borderWidth: 1,
      grainAmount: 6, vignetteStrength: 40,
      saturation: 100, contrast: 100, brightness: 100, hueRotate: 0,
      radius: 14,
    },
    advanced: { customCSS: "" },
  };
}

function getAppearanceDefaults() {
  return typeof window.getDefaultConfig === "function" ? window.getDefaultConfig() : fallbackAppearance();
}

function mergeAppearanceConfig(saved = {}) {
  const def = getAppearanceDefaults();
  const merged = { ...def };
  for (const key of Object.keys(def)) {
    merged[key] = { ...def[key], ...(saved?.[key] || {}) };
  }
  return merged;
}

function hasAuthCallbackPayload() {
  if (typeof window === "undefined") return false;
  const search = window.location.search || "";
  const hash = window.location.hash || "";
  return search.includes("code=") || hash.includes("access_token") || hash.includes("refresh_token");
}

function hexA(hex, a) {
  if (!hex || hex[0] !== "#") return hex;
  const n = hex.length === 4 ? hex.replace(/#(.)(.)(.)/, "#$1$1$2$2$3$3") : hex;
  const r = parseInt(n.slice(1, 3), 16), g = parseInt(n.slice(3, 5), 16), b = parseInt(n.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function hexLuminance(hex) {
  if (!hex || hex[0] !== "#") return null;
  const n = hex.length === 4 ? hex.replace(/#(.)(.)(.)/, "#$1$1$2$2$3$3") : hex;
  const channels = [n.slice(1, 3), n.slice(3, 5), n.slice(5, 7)].map((v) => {
    const c = parseInt(v, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(a, b) {
  const la = hexLuminance(a);
  const lb = hexLuminance(b);
  if (la == null || lb == null) return 7;
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

function accentInkFor(...stops) {
  const whiteScore = Math.min(...stops.map((stop) => contrastRatio("#ffffff", stop)));
  const darkScore = Math.min(...stops.map((stop) => contrastRatio("#111318", stop)));
  return darkScore > whiteScore ? "#111318" : "#ffffff";
}

function patternOpacityFor(bg) {
  const requested = Math.max(0, Number(bg.patternOpacity || 0));
  const size = Math.max(1, Number(bg.patternSize || 22));
  const densityCap = Math.min(0.16, Math.max(0.06, size / 90));
  return Math.min(requested, densityCap);
}

function bgCSS(bg) {
  const { type, color1, color2, color3, gradientAngle, radialPos, imageUrl, imageDim } = bg;
  const posMap = { top: "50% 0%", center: "50% 50%", bottom: "50% 100%", left: "0% 50%", right: "100% 50%" };
  switch (type) {
    case "solid": return color1;
    case "radial": return `radial-gradient(circle at ${posMap[radialPos] || "50% 0%"}, ${color2}, ${color1})`;
    case "conic": return `conic-gradient(from ${gradientAngle}deg at 50% 50%, ${color1}, ${color2}, ${color3}, ${color1})`;
    case "mesh": return `radial-gradient(at 0% 0%, ${color1} 0px, transparent 50%), radial-gradient(at 100% 0%, ${color2} 0px, transparent 50%), radial-gradient(at 50% 100%, ${color3} 0px, transparent 50%), ${color1}`;
    case "animated": return `linear-gradient(${gradientAngle}deg, ${color1}, ${color2}, ${color3}, ${color2})`;
    case "image": return imageUrl
      ? `linear-gradient(rgba(0,0,0,${imageDim / 100}), rgba(0,0,0,${imageDim / 100})), url("${imageUrl}") center/cover`
      : `linear-gradient(${gradientAngle}deg, ${color1}, ${color2})`;
    default: return `linear-gradient(${gradientAngle}deg, ${color1}, ${color2})`;
  }
}

function patternCSS(bg) {
  const { pattern, patternColor, patternSize, patternOpacity } = bg;
  if (!pattern || pattern === "none") return null;
  const opacity = patternOpacityFor(bg);
  const col = hexA(patternColor, opacity);
  const s = patternSize;
  const map = {
    dots: { backgroundImage: `radial-gradient(${col} 1.5px, transparent 1.5px)`, backgroundSize: `${s}px ${s}px` },
    grid: { backgroundImage: `linear-gradient(${col} 1px, transparent 1px), linear-gradient(90deg, ${col} 1px, transparent 1px)`, backgroundSize: `${s}px ${s}px` },
    linesH: { backgroundImage: `repeating-linear-gradient(0deg, ${col} 0 1px, transparent 1px ${s}px)` },
    linesV: { backgroundImage: `repeating-linear-gradient(90deg, ${col} 0 1px, transparent 1px ${s}px)` },
    diagonal: { backgroundImage: `repeating-linear-gradient(45deg, ${col} 0 1px, transparent 1px ${s}px)` },
    crosshatch: { backgroundImage: `repeating-linear-gradient(45deg, ${col} 0 1px, transparent 1px ${s}px), repeating-linear-gradient(-45deg, ${col} 0 1px, transparent 1px ${s}px)` },
    checker: { backgroundImage: `conic-gradient(${col} 25%, transparent 0 50%, ${col} 0 75%, transparent 0)`, backgroundSize: `${s}px ${s}px` },
    plus: { backgroundImage: `linear-gradient(${col} 2px, transparent 2px), linear-gradient(90deg, ${col} 2px, transparent 2px)`, backgroundSize: `${s}px ${s}px`, backgroundPosition: "center" },
    waves: { backgroundImage: `radial-gradient(circle at 50% 100%, transparent ${s / 2.4}px, ${col} ${s / 2.4}px, ${col} ${s / 2.2}px, transparent ${s / 2.2}px)`, backgroundSize: `${s}px ${s}px` },
    noise: { backgroundImage: NOISE_URI, opacity: Math.min(0.45, opacity * 3) },
  };
  return map[pattern] || null;
}

function gradeCSS(fx) {
  // Return "none" when the colour grade is neutral. A real `filter` value makes
  // the element a containing block for position:fixed descendants (which would
  // trap the ambient glows and make them scroll), so we avoid it unless needed.
  const neutral =
    Number(fx.saturation) === 100 && Number(fx.contrast) === 100 &&
    Number(fx.brightness) === 100 && Number(fx.hueRotate) === 0;
  if (neutral) return "none";
  return `saturate(${fx.saturation}%) contrast(${fx.contrast}%) brightness(${fx.brightness}%) hue-rotate(${fx.hueRotate}deg)`;
}

function appearanceClasses(app) {
  const fx = app.effects;
  return [
    "ck-appearance",
    fx.smoothScroll && "ck-smooth",
    !fx.animations && "ck-no-animations",
    fx.gradientBorders && "ck-gradient-borders",
    fx.glowButtons && "ck-glow-buttons",
    fx.neonText && "ck-neon-text",
    fx.shimmer && "ck-shimmer",
    fx.parallax && "ck-parallax",
    !fx.cardHoverLift && "ck-card-hover-off",
  ].filter(Boolean).join(" ");
}

function appearanceVars(app) {
  const c = app.colors;
  const t = app.typography;
  const fx = app.effects;
  const radius = Number(fx.radius || t.radius || 14);
  const shadow = Number(fx.shadowDepth || 50);
  const glow = Number(fx.glowIntensity || 50);
  const accentInk = accentInkFor(c.accentBright, c.accent, c.accentDim);
  return {
    "--font": t.fontFamily,
    "--ck-heading-size": `${Number(t.headingSize || 40)}px`,
    "--bg": c.bg,
    "--bg-grad-top": c.surface,
    "--surface": c.surface,
    "--surface-2": c.surface2,
    "--surface-3": c.surface2,
    "--border": c.border,
    "--border-soft": hexA(c.border, 0.62),
    "--border-strong": hexA(c.textTertiary, 0.55),
    "--text": c.text,
    "--text-2": c.textSecondary,
    "--text-3": c.textTertiary,
    "--text-4": hexA(c.textTertiary, 0.72),
    "--accent": c.accent,
    "--accent-hi": c.accentBright,
    "--accent-dim": c.accentDim,
    "--accent-ink": accentInk,
    "--accent-ink-muted": hexA(accentInk, 0.76),
    "--accent-soft": hexA(c.accent, 0.14),
    "--accent-line": hexA(c.accent, 0.4),
    "--accent-glow": hexA(c.accent, 0.18 + glow / 260),
    "--ok": c.success,
    "--ok-bg": hexA(c.success, 0.13),
    "--warn": c.warning,
    "--warn-bg": hexA(c.warning, 0.13),
    "--down": c.danger,
    "--down-bg": hexA(c.danger, 0.13),
    "--r-xs": `${Math.max(3, radius - 7)}px`,
    "--r-sm": `${Math.max(5, radius - 4)}px`,
    "--r": `${radius}px`,
    "--r-lg": `${radius + 4}px`,
    "--r-xl": `${radius + 12}px`,
    "--sh-sm": `0 1px 2px rgba(0,0,0,${0.2 + shadow / 420})`,
    "--sh": `0 ${6 + shadow / 10}px ${18 + shadow / 3}px -9px rgba(0,0,0,${0.32 + shadow / 260})`,
    "--sh-lg": `0 ${22 + shadow / 4}px ${54 + shadow / 3}px -22px rgba(0,0,0,${0.45 + shadow / 300})`,
    "--ck-animation-speed": Math.max(0.1, Number(fx.animationSpeed || 1)),
    "--ck-card-lift": fx.cardHoverLift ? "-4px" : "0px",
    "--ck-border-width": `${Number(fx.borderWidth ?? 1)}px`,
    "--ck-nav-bg": fx.glassNav ? hexA(c.bg, 0.82) : c.bg,
    "--ck-nav-blur": fx.glassNav ? "blur(18px)" : "none",
    "--ck-footer-bg": c.bg,
    "--ck-cursor-x": "50vw",
    "--ck-cursor-y": "32vh",
    "--ck-scroll-y": "0px",
  };
}

function AppearanceBackdrop({ appearance }) {
  const bg = appearance.background;
  const fx = appearance.effects;
  const pattern = patternCSS(bg);
  const imageBlur = bg.type === "image" ? Number(bg.imageBlur || 0) : 0;
  const vignette = Number(bg.vignette ? bg.vignetteStrength : fx.vignetteStrength);
  const transforms = [];
  if (fx.parallax) transforms.push("translate3d(0, calc(var(--ck-scroll-y, 0px) * -0.08), 0)");
  if (imageBlur || fx.parallax) transforms.push(`scale(${imageBlur ? 1.08 : 1.04})`);
  return (
    <div className="ck-backdrop" aria-hidden="true">
      <div
        className="ck-bg-paint"
        style={{
          background: bgCSS(bg),
          backgroundSize: bg.type === "animated" ? "300% 300%" : "cover",
          animation: bg.type === "animated" ? `ckBgFlow ${bg.animatedSpeed}s ease infinite` : "none",
          filter: imageBlur ? `blur(${imageBlur}px)` : "none",
          transform: transforms.length ? transforms.join(" ") : "none",
        }}
      />
      {pattern && <div className="ck-bg-pattern" style={pattern} />}
      {fx.meshGlow && <div className="ck-bg-mesh" />}
      <div className="ck-follow-glow" />
      {fx.scanlines && <div className="ck-bg-scanlines" />}
      {fx.grain && <div className="ck-bg-grain" style={{ opacity: (fx.grainAmount || 6) / 100 }} />}
      {(fx.vignette || bg.vignette) && <div className="ck-bg-vignette" style={{ boxShadow: `inset 0 0 ${vignette}px ${vignette / 1.5}px rgba(0,0,0,0.72)` }} />}
      {fx.cursorGlow && <div className="ck-cursor-glow" />}
    </div>
  );
}

function AppearanceDynamicStyles({ appearance }) {
  const fx = appearance.effects;
  const customCSS = appearance.advanced?.customCSS || "";
  return (
    <>
      <style>{`
        @keyframes ckBgFlow { 0%{background-position:0% 50%} 50%{background-position:100% 50%} 100%{background-position:0% 50%} }
        #scrollroot.ck-smooth { scroll-behavior: smooth; }
        #scrollroot .ck-backdrop { position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; filter: ${gradeCSS(fx)}; }
        #scrollroot .ck-bg-paint, #scrollroot .ck-bg-pattern, #scrollroot .ck-bg-mesh, #scrollroot .ck-follow-glow, #scrollroot .ck-bg-scanlines, #scrollroot .ck-bg-grain, #scrollroot .ck-bg-vignette, #scrollroot .ck-cursor-glow { position: absolute; inset: 0; pointer-events: none; }
        #scrollroot .ck-bg-pattern { opacity: 1; }
        #scrollroot .ck-bg-mesh { background: radial-gradient(720px 540px at 62% 28%, var(--accent-glow) 0%, transparent 72%), radial-gradient(640px 520px at 22% 78%, var(--accent-soft) 0%, transparent 74%); }
        #scrollroot .ck-follow-glow { background: radial-gradient(680px 520px at 58% 24%, var(--accent-glow) 0%, transparent 74%); opacity: 0.38; }
        #scrollroot .ck-bg-scanlines { background-image: repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0, rgba(0,0,0,0.18) 1px, transparent 1px, transparent 3px); mix-blend-mode: multiply; }
        #scrollroot .ck-bg-grain { background-image: ${NOISE_URI}; mix-blend-mode: overlay; }
        #scrollroot .ck-cursor-glow { background: radial-gradient(420px circle at var(--ck-cursor-x) var(--ck-cursor-y), var(--accent-glow), transparent 58%); opacity: 0.9; }
        #scrollroot .ck-content { position: relative; z-index: 1; min-height: 100%; display: flex; flex-direction: column; filter: ${gradeCSS(fx)}; padding-top: 68px; }
        #scrollroot .ck-content.no-nav { padding-top: 0; }
        #scrollroot .ck-main { flex: 1 0 auto; min-width: 0; }
        #scrollroot .display { font-size: var(--ck-heading-size); letter-spacing: 0; }
        #scrollroot.ck-parallax .ck-bg-paint { will-change: transform; }
        #scrollroot .ck-first-paint { min-height: 100vh; display: grid; place-items: center; background: #101214; color: #f4f4f5; }
        #scrollroot .ck-first-paint-inner { width: min(860px, calc(100vw - 40px)); display: grid; gap: 18px; }
        #scrollroot .ck-first-paint-bar, #scrollroot .ck-first-paint-card { background: linear-gradient(100deg, #1f2326 30%, #2a2f33 50%, #1f2326 70%); background-size: 200% 100%; animation: ckFirstPaint 1.2s ease infinite; border-radius: 8px; }
        #scrollroot .ck-first-paint-bar { height: 14px; }
        #scrollroot .ck-first-paint-card { height: 132px; border: 1px solid #2f3438; }
        #scrollroot .ck-first-paint-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
        @keyframes ckFirstPaint { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        @media (max-width: 700px) { #scrollroot .ck-first-paint-grid { grid-template-columns: 1fr; } }
        #scrollroot footer { flex-shrink: 0; }
        #scrollroot .dsh { background: transparent; }
        #scrollroot.ck-no-animations *, #scrollroot.ck-no-animations *::before, #scrollroot.ck-no-animations *::after { animation-duration: 0.001ms !important; animation-delay: 0ms !important; transition-duration: 0.001ms !important; scroll-behavior: auto !important; }
        #scrollroot.ck-no-animations .ck-reveal { opacity: 1 !important; transform: none !important; filter: none !important; }
        #scrollroot.ck-gradient-borders .card, #scrollroot.ck-gradient-borders .dsh-card, #scrollroot.ck-gradient-borders .app-sec, #scrollroot.ck-gradient-borders .setg-sec, #scrollroot.ck-gradient-borders .tkt-list-wrap, #scrollroot.ck-gradient-borders .tkt-thread-wrap { border-color: var(--accent-line) !important; border-width: var(--ck-border-width); }
        #scrollroot.ck-glow-buttons .btn-accent, #scrollroot.ck-glow-buttons .dsh-btn-accent { box-shadow: 0 1px 0 rgba(255,255,255,0.2) inset, 0 ${10 + fx.glowIntensity / 3}px ${24 + fx.glowIntensity / 2}px -14px var(--accent-glow); }
        #scrollroot:not(.ck-glow-buttons) .btn-accent, #scrollroot:not(.ck-glow-buttons) .dsh-btn-accent { box-shadow: none; }
        #scrollroot.ck-neon-text .display, #scrollroot.ck-neon-text .dsh-top-title, #scrollroot.ck-neon-text .login-title { color: var(--accent-hi); text-shadow: 0 0 ${8 + fx.glowIntensity / 4}px var(--accent-glow); }
        #scrollroot.ck-shimmer .btn, #scrollroot.ck-shimmer .dsh-btn, #scrollroot.ck-shimmer .card { position: relative; overflow: hidden; }
        #scrollroot.ck-shimmer .btn::after, #scrollroot.ck-shimmer .dsh-btn::after, #scrollroot.ck-shimmer .card::after { content: ""; position: absolute; inset: -20% auto -20% -70%; width: 48%; transform: skewX(-18deg); background: linear-gradient(90deg, transparent, rgba(255,255,255,0.18), transparent); transition: transform calc(0.72s / var(--ck-animation-speed)) var(--ease); pointer-events: none; }
        #scrollroot.ck-shimmer .btn:hover::after, #scrollroot.ck-shimmer .dsh-btn:hover::after, #scrollroot.ck-shimmer .card:hover::after { transform: translateX(360%) skewX(-18deg); }
        #scrollroot.ck-card-hover-off .card:hover { transform: none !important; }
      `}</style>
      {customCSS ? <style>{customCSS}</style> : null}
    </>
  );
}

function FirstPaintSkeleton() {
  return (
    <div className="ck-first-paint" aria-busy="true" aria-label="Loading storefront">
      <div className="ck-first-paint-inner">
        <div className="ck-first-paint-bar" style={{ width: "28%" }} />
        <div className="ck-first-paint-bar" style={{ width: "64%", height: 42 }} />
        <div className="ck-first-paint-bar" style={{ width: "48%" }} />
        <div className="ck-first-paint-grid">
          <div className="ck-first-paint-card" />
          <div className="ck-first-paint-card" />
          <div className="ck-first-paint-card" />
        </div>
      </div>
    </div>
  );
}

function ProductRoute({ go, openProduct }) {
  const { productId } = useParams();
  const products = window.CK?.PRODUCTS || [];
  const product = products.find((p) => p.id === productId);

  if (!product && products.length === 0) {
    return <div style={{ minHeight: "100vh", background: "var(--bg)" }} />;
  }

  if (!product) return <NotFound go={go} />;
  if (product.visible === false && !window.CK?.IS_ADMIN) return <NotFound go={go} />;

  return <ProductDetail product={product} go={go} openProduct={openProduct} />;
}

/* ----------------------------------------------------------------
   App shell - uses React Router hooks
---------------------------------------------------------------- */
function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const path = location.pathname;

  const [activeProduct, setActiveProduct] = React.useState(null);
  const [authStatus, setAuthStatus] = React.useState(() => supabase ? "checking" : "signed_out");
  const [isAdmin, setIsAdmin] = React.useState(false);
  // We paint instantly from cache; revalidating only gates private routes while
  // the fresh auth-scoped store is in flight.
  const [revalidating, setRevalidating] = React.useState(true);
  const [hasLoadedStore, setHasLoadedStore] = React.useState(false);
  const [, setStoreRevision] = React.useState(0);
  const [, setStatusRevision] = React.useState(0);
  const [, setCurrencyRevision] = React.useState(0);
  const [appearance, setAppearance] = React.useState(() => mergeAppearanceConfig(window.CK?.APPEARANCE));
  const scrollRef = React.useRef(null);
  const storeRequestRef = React.useRef(0);

  const applyFreshStore = React.useCallback(() => {
    setAppearance(mergeAppearanceConfig(window.CK?.APPEARANCE));
    setIsAdmin(Boolean(window.CK?.IS_ADMIN));
    setStoreRevision((v) => v + 1);
  }, []);

  const refreshStore = React.useCallback(async ({ bootstrap = false } = {}) => {
    const requestId = ++storeRequestRef.current;
    setRevalidating(true);
    try {
      if (bootstrap) await window.CKData.bootstrapFirstOwner();
      await window.CKData.loadCheapKeyzStore();
    } finally {
      if (storeRequestRef.current !== requestId) return;
      applyFreshStore();
      setHasLoadedStore(true);
      setRevalidating(false);
    }
  }, [applyFreshStore]);

  // Revalidate the store in the background. The page is already rendered from
  // cache; this just refreshes it with the current auth scope.
  React.useEffect(() => {
    let live = true;
    (async () => {
      try {
        let signedIn = false;
        if (supabase) {
          const { data: sessionData } = await supabase.auth.getSession();
          if (sessionData.session) {
            const { data: userData, error } = await supabase.auth.getUser();
            signedIn = Boolean(userData.user) && !error;
          }
          if (live) setAuthStatus(signedIn ? "signed_in" : hasAuthCallbackPayload() ? "checking" : "signed_out");
        } else if (live) {
          setAuthStatus("signed_out");
        }
        if (signedIn) await window.CKData.bootstrapFirstOwner();
        await window.CKData.loadCheapKeyzStore();
      } finally {
        if (!live) return;
        applyFreshStore();
        setHasLoadedStore(true);
        setRevalidating(false);
      }
    })();
    return () => { live = false; };
  }, [applyFreshStore]);

  // Appearance event listener
  React.useEffect(() => {
    const onAppearance = (e) => setAppearance(mergeAppearanceConfig(e.detail || window.CK?.APPEARANCE));
    window.addEventListener(APPEARANCE_EVENT, onAppearance);
    return () => window.removeEventListener(APPEARANCE_EVENT, onAppearance);
  }, []);

  React.useEffect(() => {
    const onCurrency = () => setCurrencyRevision((value) => value + 1);
    window.addEventListener(CURRENCY_EVENT, onCurrency);
    return () => window.removeEventListener(CURRENCY_EVENT, onCurrency);
  }, []);

  React.useEffect(() => {
    let live = true;
    (async () => {
      try {
        const res = await fetch("/api/status", { headers: { accept: "application/json" } });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) return;
        window.CK_STATUS_EXPLOITS = Array.isArray(json.exploits) ? json.exploits : [];
        if (live) setStatusRevision((v) => v + 1);
      } catch {
        /* Status links fall back to their manual label when the live feed is unavailable. */
      }
    })();
    return () => { live = false; };
  }, [hasLoadedStore]);

  // Keep auth-driven views in sync with Supabase without doing async work inside
  // Supabase's callback.
  React.useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") {
        if (!session && hasAuthCallbackPayload()) return;
        setAuthStatus(session ? "signed_in" : "signed_out");
        return;
      }
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        setAuthStatus(session ? "signed_in" : "signed_out");
        window.setTimeout(() => refreshStore({ bootstrap: event === "SIGNED_IN" }), 0);
        return;
      }
      if (event === "SIGNED_OUT") {
        setAuthStatus("signed_out");
        setIsAdmin(false);
        window.setTimeout(() => refreshStore(), 0);
      }
    });
    return () => subscription.unsubscribe();
  }, [refreshStore]);

  React.useEffect(() => {
    if (authStatus !== "checking") return;
    const id = window.setTimeout(() => {
      setAuthStatus((current) => current === "checking" ? "signed_out" : current);
    }, 9000);
    return () => window.clearTimeout(id);
  }, [authStatus]);

  React.useEffect(() => {
    const name = window.CK?.SETTINGS?.general?.storeName || "CheapKeyz";
    document.title = path === "/" ? name : `${name} - ${path.split("/").filter(Boolean)[0] || "Home"}`;
  }, [path, hasLoadedStore]);

  const scrollTop = React.useCallback(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, []);

  const go = React.useCallback((r) => {
    if (r === "product") return; // use openProduct
    setActiveProduct(null);
    // /dashboard is a private route — the route guard renders 404 for non-admins.
    if (r === "dashboard") { navigate("/dashboard"); scrollTop(); return; }
    navigate(r === "home" ? "/" : `/${r}`);
    scrollTop();
  }, [navigate, scrollTop]);

  const openDashboard = React.useCallback(() => go("dashboard"), [go]);

  const openProduct = React.useCallback((p) => {
    setActiveProduct(p);
    navigate(`/shop/${encodeURIComponent(p.id)}`);
    scrollTop();
  }, [navigate, scrollTop]);

  const loginWithDiscord = React.useCallback(async () => {
    if (!supabase) { alert("Supabase is not configured."); return; }
    await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: `${window.location.origin}/account` },
    });
  }, []);

  const logout = React.useCallback(async () => {
    await supabase?.auth.signOut();
    setAuthStatus("signed_out");
    setIsAdmin(false);
    navigate("/");
    scrollTop();
  }, [navigate, scrollTop]);

  const clampCursor = React.useCallback((event) => {
    const inset = Math.min(320, Math.max(120, Math.min(event.currentTarget.clientWidth, event.currentTarget.clientHeight) * 0.24));
    return {
      x: Math.min(Math.max(event.clientX, inset), event.currentTarget.clientWidth - inset),
      y: Math.min(Math.max(event.clientY, inset), event.currentTarget.clientHeight - inset),
    };
  }, []);

  const handlePointerMove = React.useCallback((event) => {
    if (!scrollRef.current) return;
    const cursor = clampCursor(event);
    scrollRef.current.style.setProperty("--ck-cursor-x", `${cursor.x}px`);
    scrollRef.current.style.setProperty("--ck-cursor-y", `${cursor.y}px`);
  }, [clampCursor]);

  const handleScroll = React.useCallback((event) => {
    event.currentTarget.style.setProperty("--ck-scroll-y", `${event.currentTarget.scrollTop || 0}px`);
  }, []);

  const isDashboard = path === "/dashboard";
  const isProductPath = path.startsWith("/shop/");
  const maintenance = Boolean(window.CK?.SETTINGS?.store?.maintenance) && !isDashboard;
  const hasCachedPublicStore = Boolean(
    (window.CK?.PRODUCTS || []).length ||
    (window.CK?.CATEGORIES || []).length > 1 ||
    (window.CK?.FAQ || []).length ||
    window.CK?.APPEARANCE?.colors ||
    window.CK?.SETTINGS?.general?.tagline
  );
  const publicStoreReady = hasLoadedStore || hasCachedPublicStore;

  const showChrome = !isDashboard && !maintenance && publicStoreReady;
  const isLoggedIn = authStatus === "signed_in";
  const storeStatus = privateStoreRouteStatus({ revalidating, hasLoadedStore });
  const accountMode = accountRouteMode({ authStatus, storeStatus });
  const dashboardMode = dashboardRouteMode({ authStatus, storeStatus, isAdmin });

  const rootStyle = {
    ...appearanceVars(appearance),
    height: "100vh",
    overflowY: "auto",
    overflowX: "hidden",
    scrollbarGutter: "stable",
    position: "relative",
    background: "var(--bg)",
    fontFamily: appearance.typography.fontFamily,
    fontSize: appearance.typography.bodySize,
    lineHeight: appearance.typography.lineHeight,
    letterSpacing: `${appearance.typography.letterSpacing}em`,
    fontWeight: appearance.typography.fontWeight,
  };

  const p = { go, openProduct };

  return (
    <div id="scrollroot" ref={scrollRef} className={appearanceClasses(appearance)} style={rootStyle} onPointerMove={handlePointerMove} onScroll={handleScroll}>
      <AppearanceDynamicStyles appearance={appearance} />
      <AppearanceBackdrop appearance={appearance} />
      <div className={`ck-content${showChrome ? "" : " no-nav"}`}>
        {showChrome && <Nav path={path} go={go} />}

        <main className="ck-main">
        {!publicStoreReady && !isDashboard ? (
          <FirstPaintSkeleton />
        ) : activeProduct ? (
          <ProductDetail
            product={activeProduct}
            go={(r) => { setActiveProduct(null); if (r !== "product") go(r); }}
            openProduct={openProduct}
          />
        ) : maintenance ? (
          <Maintenance go={go} />
        ) : (
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<Home {...p} />} />
            <Route path="/shop" element={<Shop {...p} />} />
            <Route path="/shop/:productId" element={<ProductRoute {...p} />} />
            <Route path="/status" element={<Status go={go} openProduct={openProduct} />} />
            <Route path="/account" element={<Account go={go} openProduct={openProduct} isLoggedIn={isLoggedIn} accountLoading={accountMode === "checking"} loginWithDiscord={loginWithDiscord} logout={logout} />} />
            {/* Private route: only active admins (Owner/Admin/Support) see the dashboard.
                Everyone else — logged out or not an admin — gets a 404, so the
                dashboard's existence is never revealed. While the first auth/store
                check is still in flight we show a neutral screen (not a 404 flash). */}
            <Route path="/dashboard" element={
              dashboardMode === "dashboard"
                ? <AdminDashboard go={go} logout={logout} />
                : dashboardMode === "checking"
                  ? <div style={{ minHeight: "100vh", background: "var(--bg)" }} />
                  : <NotFound go={go} />
            } />
            <Route path="/tos" element={<ToS go={go} />} />
            <Route path="/privacy" element={<PrivacyPolicy go={go} />} />
            <Route path="/maintenance" element={<Maintenance go={go} />} />
            <Route path="*" element={<NotFound go={go} />} />
          </Routes>
        )}
        </main>

        {showChrome && !activeProduct && !maintenance && <Footer go={go} openDashboard={openDashboard} />}
      </div>
    </div>
  );
}

/* Make utility functions accessible as globals for dashboard sections (Appearance.jsx) */
window.bgCSS = bgCSS;
window.patternCSS = patternCSS;
window.hexA = hexA;

function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
