import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from "../lib/supabase";

const APPEARANCE_EVENT = "cheapkeyz:appearance";
const NOISE_URI = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")";

function fallbackAppearance() {
  return {
    colors: {
      accent: "#7c3aed", accentBright: "#b794f6", accentDim: "#5b21b6",
      bg: "#1a1a1a", surface: "#222127", surface2: "#2c2b33", border: "#3a3942",
      text: "#f5f5f7", textSecondary: "#b3b2bd", textTertiary: "#76757f",
      success: "#34d399", warning: "#fbbf24", danger: "#f87171",
    },
    typography: { fontFamily: "Geist, system-ui, sans-serif", headingSize: 36, bodySize: 15, letterSpacing: -0.01, lineHeight: 1.55, fontWeight: "400" },
    background: {
      type: "gradient", color1: "#161519", color2: "#1f1e24", color3: "#2a1840",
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

function hexA(hex, a) {
  if (!hex || hex[0] !== "#") return hex;
  const n = hex.length === 4 ? hex.replace(/#(.)(.)(.)/, "#$1$1$2$2$3$3") : hex;
  const r = parseInt(n.slice(1, 3), 16), g = parseInt(n.slice(3, 5), 16), b = parseInt(n.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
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
  const col = hexA(patternColor, patternOpacity);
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
    noise: { backgroundImage: NOISE_URI, opacity: Math.min(1, patternOpacity * 4) },
  };
  return map[pattern] || null;
}

function gradeCSS(fx) {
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
  return {
    "--font": t.fontFamily,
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
  };
}

function AppearanceBackdrop({ appearance }) {
  const bg = appearance.background;
  const fx = appearance.effects;
  const pattern = patternCSS(bg);
  const imageBlur = bg.type === "image" ? Number(bg.imageBlur || 0) : 0;
  const vignette = Number(bg.vignette ? bg.vignetteStrength : fx.vignetteStrength);
  return (
    <div className="ck-backdrop" aria-hidden="true">
      <div
        className="ck-bg-paint"
        style={{
          background: bgCSS(bg),
          backgroundSize: bg.type === "animated" ? "300% 300%" : "cover",
          animation: bg.type === "animated" ? `ckBgFlow ${bg.animatedSpeed}s ease infinite` : "none",
          filter: imageBlur ? `blur(${imageBlur}px)` : "none",
          transform: imageBlur ? "scale(1.08)" : "none",
        }}
      />
      {pattern && <div className="ck-bg-pattern" style={pattern} />}
      {fx.meshGlow && <div className="ck-bg-mesh" />}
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
        #scrollroot .ck-bg-paint, #scrollroot .ck-bg-pattern, #scrollroot .ck-bg-mesh, #scrollroot .ck-bg-scanlines, #scrollroot .ck-bg-grain, #scrollroot .ck-bg-vignette, #scrollroot .ck-cursor-glow { position: absolute; inset: 0; pointer-events: none; }
        #scrollroot .ck-bg-pattern { opacity: 1; }
        #scrollroot .ck-bg-mesh { background: radial-gradient(44% 48% at 82% 8%, var(--accent-glow), transparent), radial-gradient(38% 42% at 8% 86%, var(--accent-soft), transparent); }
        #scrollroot .ck-bg-scanlines { background-image: repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0, rgba(0,0,0,0.18) 1px, transparent 1px, transparent 3px); mix-blend-mode: multiply; }
        #scrollroot .ck-bg-grain { background-image: ${NOISE_URI}; mix-blend-mode: overlay; }
        #scrollroot .ck-cursor-glow { background: radial-gradient(420px circle at var(--ck-cursor-x) var(--ck-cursor-y), var(--accent-glow), transparent 58%); opacity: 0.9; }
        #scrollroot .ck-content { position: relative; z-index: 1; min-height: 100%; filter: ${gradeCSS(fx)}; }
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

/* ----------------------------------------------------------------
   App shell - uses React Router hooks
---------------------------------------------------------------- */
function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const path = location.pathname;

  const [activeProduct, setActiveProduct] = React.useState(null);
  const [isLoggedIn, setIsLoggedIn] = React.useState(false);
  const [isAdmin, setIsAdmin] = React.useState(false);
  // We paint instantly from cache; `revalidating` only drives a slim top
  // progress bar while the first fresh fetch is in flight. There is no
  // blocking loading screen, so the UI can never hang on "Loading…".
  const [revalidating, setRevalidating] = React.useState(true);
  const [appearance, setAppearance] = React.useState(() => mergeAppearanceConfig(window.CK?.APPEARANCE));
  const scrollRef = React.useRef(null);

  // Revalidate the store in the background. The page is already rendered from
  // cache; this just refreshes it. Bootstrap runs fire-and-forget so it can
  // never block the data load.
  React.useEffect(() => {
    let live = true;
    (async () => {
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session) window.CKData.bootstrapFirstOwner().catch(() => {});
      }
      try {
        await window.CKData.loadCheapKeyzStore();
      } finally {
        if (!live) return;
        setAppearance(mergeAppearanceConfig(window.CK?.APPEARANCE));
        setIsAdmin(Boolean(window.CK?.IS_ADMIN));
        setRevalidating(false);
      }
    })();
    return () => { live = false; };
  }, []);

  // Appearance event listener
  React.useEffect(() => {
    const onAppearance = (e) => setAppearance(mergeAppearanceConfig(e.detail || window.CK?.APPEARANCE));
    window.addEventListener(APPEARANCE_EVENT, onAppearance);
    return () => window.removeEventListener(APPEARANCE_EVENT, onAppearance);
  }, []);

  // Auth state - also handles OAuth callback token processing
  React.useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setIsLoggedIn(Boolean(data.session));
    });
  }, []);

  React.useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" && session) {
        setIsLoggedIn(true);
        await window.CKData.bootstrapFirstOwner();
        // Re-load the store under the new session so admin-scoped data and IS_ADMIN are accurate.
        await window.CKData.loadCheapKeyzStore();
        setAppearance(mergeAppearanceConfig(window.CK?.APPEARANCE));
        setIsAdmin(Boolean(window.CK?.IS_ADMIN));
      }
      if (event === "SIGNED_OUT") { setIsLoggedIn(false); setIsAdmin(false); }
    });
    return () => subscription.unsubscribe();
  }, []);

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
    scrollTop();
  }, [scrollTop]);

  const addToCart = React.useCallback((p, key) => {
    console.log("Add to cart - will integrate with backend later", p, key);
  }, []);

  const loginWithDiscord = React.useCallback(async () => {
    if (!supabase) { alert("Supabase is not configured."); return; }
    await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: `${window.location.origin}/account` },
    });
  }, []);

  const logout = React.useCallback(async () => {
    await supabase?.auth.signOut();
    setIsLoggedIn(false);
    navigate("/");
    scrollTop();
  }, [navigate, scrollTop]);

  const handlePointerMove = React.useCallback((event) => {
    if (!appearance.effects.cursorGlow || !scrollRef.current) return;
    scrollRef.current.style.setProperty("--ck-cursor-x", `${event.clientX}px`);
    scrollRef.current.style.setProperty("--ck-cursor-y", `${event.clientY}px`);
  }, [appearance.effects.cursorGlow]);

  const isDashboard = path === "/dashboard";
  const maintenance = Boolean(window.CK?.SETTINGS?.store?.maintenance) && !isDashboard;

  const showChrome = !isDashboard && !maintenance && !activeProduct;

  const rootStyle = {
    ...appearanceVars(appearance),
    height: "100vh",
    overflowY: "auto",
    overflowX: "hidden",
    position: "relative",
    background: "var(--bg)",
    fontFamily: appearance.typography.fontFamily,
    fontSize: appearance.typography.bodySize,
    lineHeight: appearance.typography.lineHeight,
    letterSpacing: `${appearance.typography.letterSpacing}em`,
    fontWeight: appearance.typography.fontWeight,
  };

  const p = { go, openProduct, addToCart };

  return (
    <div id="scrollroot" ref={scrollRef} className={appearanceClasses(appearance)} style={rootStyle} onPointerMove={handlePointerMove}>
      <AppearanceDynamicStyles appearance={appearance} />
      <AppearanceBackdrop appearance={appearance} />
      {/* Slim, non-blocking progress bar — the only "loading" indicator. */}
      <div className={`ck-topbar ${revalidating ? "on" : ""}`} aria-hidden="true" />
      <div className="ck-content">
        {showChrome && <Nav path={path} go={go} />}

        {activeProduct ? (
          <ProductDetail
            product={activeProduct}
            go={(r) => { setActiveProduct(null); if (r !== "product") go(r); }}
            openProduct={openProduct}
            addToCart={addToCart}
          />
        ) : maintenance ? (
          <Maintenance go={go} />
        ) : (
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<Home {...p} />} />
            <Route path="/shop" element={<Shop {...p} />} />
            <Route path="/status" element={<Status go={go} />} />
            <Route path="/account" element={<Account go={go} openProduct={openProduct} isLoggedIn={isLoggedIn} loginWithDiscord={loginWithDiscord} />} />
            {/* Private route: only active admins (Owner/Admin/Support) see the dashboard.
                Everyone else — logged out or not an admin — gets a 404, so the
                dashboard's existence is never revealed. While the first auth/store
                check is still in flight we show a neutral screen (not a 404 flash). */}
            <Route path="/dashboard" element={
              isAdmin
                ? <AdminDashboard go={go} logout={logout} />
                : revalidating
                  ? <div style={{ minHeight: "100vh" }} />
                  : <NotFound go={go} />
            } />
            <Route path="/tos" element={<ToS go={go} />} />
            <Route path="/privacy" element={<PrivacyPolicy go={go} />} />
            <Route path="/maintenance" element={<Maintenance go={go} />} />
            <Route path="*" element={<NotFound go={go} />} />
          </Routes>
        )}

        {showChrome && !activeProduct && !maintenance && <Footer go={go} openDashboard={openDashboard} />}
      </div>
      <style>{`
        .ck-topbar {
          position: fixed; top: 0; left: 0; height: 2px; width: 0;
          z-index: 90; pointer-events: none; border-radius: 0 2px 2px 0;
          background: linear-gradient(90deg, var(--accent), var(--accent-hi));
          box-shadow: 0 0 10px var(--accent-glow);
          opacity: 0; transition: width 0.4s var(--ease), opacity 0.3s var(--ease);
        }
        .ck-topbar.on { width: 78%; opacity: 1; transition: width 8s cubic-bezier(0.1,0.7,0.2,1), opacity 0.3s var(--ease); }
      `}</style>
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
