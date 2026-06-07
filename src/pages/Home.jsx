import React from 'react';

/* Convia - Home page */
function Home({ go, openProduct }) {
  const { PRODUCTS, PAYMENTS, FAQ } = window.CK;
  const siteText = window.CK?.APPEARANCE?.siteText || {};
  const products = (PRODUCTS || []).filter((p) => p.visible !== false);
  const featured = products.filter((p) =>
    ["velocity", "cipher", "halo", "aurora", "nebula", "zenith", "vortex", "quantum"].includes(p.id)
  );
const heroTitle = siteText.heroTitle || "Premium Roblox keys, delivered instantly.";
  const heroSubtitle = siteText.heroSubtitle || storeTagline("Top-tier executors and key systems with live status on every product.");
  const announcement = (siteText.announcement || "").trim();
  const faqItems = Array.isArray(FAQ) ? FAQ : [];
  const [openFaq, setOpenFaq] = React.useState(0);

  const stats = [
    { n: "180K+", l: "Keys delivered" },
    { n: "42K+",  l: "Happy customers" },
    { n: "4.8/5", l: "Trustpilot" },
    { n: "<10s",  l: "Avg. delivery" },
  ];

  const trust = [
    { icon: "bolt",    h: "Instant delivery",     t: "Your key appears the second payment clears - no waiting, no manual steps, ever." },
    { icon: "shield",  h: "Live undetect status",  t: "Every product shows a real status badge. We pause sales the moment a patch drops." },
    { icon: "refresh", h: "Free replacements",     t: "If a product goes down inside your key window, your time is credited back automatically." },
    { icon: "headset", h: "Real support",          t: "A staffed Discord and ticket desk that answers in minutes, not days." },
  ];

  return (
    <div className="fade-in ck-home-page">
      <div className="ck-home-ambient" aria-hidden="true" />

      {/* ============ HERO ============ */}
      <section className="ck-home-hero" style={{ position: "relative", overflow: "hidden", paddingTop: 80, paddingBottom: 100 }}>
        {/* Grid lines - fade toward center */}
        <div className="grid-lines" style={{
          position: "absolute", inset: 0,
          maskImage: "radial-gradient(130% 95% at 65% -5%, #000 0%, transparent 72%)",
          WebkitMaskImage: "radial-gradient(130% 95% at 65% -5%, #000 0%, transparent 72%)",
        }} />

        <div className="container ck-home-hero-grid" style={{ position: "relative", display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: 52, alignItems: "center" }}>

          {/* ---- Left copy ---- */}
          <div className="fade-up">
            <div className="row gap-sm ck-home-badges" style={{ marginBottom: 24 }}>
              {announcement && <span className="badge badge-accent"><Sparkle size={11} color="var(--accent-hi)" /> {announcement}</span>}
              <span className="status ok" style={{ fontSize: 12.5 }}><span className="dot" /> All systems operational</span>
            </div>

            <h1 className="display" style={{ fontSize: "calc(var(--ck-heading-size) * 1.45)" }}>
              {heroTitle}
            </h1>

            <p className="muted" style={{ fontSize: 17, lineHeight: 1.65, marginTop: 22, maxWidth: 510 }}>
              {heroSubtitle}
            </p>

            <div className="row ck-home-actions" style={{ gap: 12, marginTop: 32 }}>
              <button className="btn btn-accent btn-lg" onClick={() => go("shop")}>
                Browse the shop <Icon name="arrow" size={17} />
              </button>
              <button
                className="btn btn-outline btn-lg"
                onClick={() => go("account")}
              >
                My account
              </button>
            </div>

            {/* Stats row */}
            <div className="ck-home-stats" style={{ display: "flex", marginTop: 48, gap: 0 }}>
              {stats.map((s, i) => (
                <div key={s.l} style={{
                  paddingRight: 26, marginRight: 26,
                  borderRight: i < stats.length - 1 ? "1px solid var(--border-soft)" : "none",
                }}>
                  <div className="mono" style={{ fontSize: 27, fontWeight: 700, letterSpacing: "-0.03em", color: "var(--text)" }}>{s.n}</div>
                  <div className="faint" style={{ fontSize: 12, marginTop: 3 }}>{s.l}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ---- Right hero panel ---- */}
          <div className="fade-up ck-home-panel" style={{ position: "relative" }}>
            <HeroPanel openProduct={openProduct} />
          </div>
        </div>

        {/* Payments strip */}
        {Boolean((PAYMENTS || []).length) && (
          <div className="container" style={{ marginTop: 56 }}>
            <Reveal y={0}>
              <div style={{ display: "flex", alignItems: "center", gap: 20, height: 44 }}>
                <span className="eyebrow" style={{ whiteSpace: "nowrap", flexShrink: 0 }}>We accept</span>
                <div style={{ width: 1, height: 22, background: "var(--border-soft)", flexShrink: 0 }} />
                <div style={{
                  flex: 1, overflow: "hidden",
                  maskImage: "linear-gradient(to right, transparent 0%, #000 8%, #000 92%, transparent 100%)",
                  WebkitMaskImage: "linear-gradient(to right, transparent 0%, #000 8%, #000 92%, transparent 100%)",
                }}>
                  <PaymentCarousel methods={PAYMENTS} />
                </div>
              </div>
            </Reveal>
          </div>
        )}
      </section>

      {/* ============ TRUST ROW ============ */}
      <section className="container" style={{ paddingBottom: 32 }}>
        <div className="ck-home-trust-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
          {trust.map((t, i) => (
            <Reveal key={t.h} y={28} delay={i * 80} style={{ height: "100%" }}>
              <div className="card" style={{ padding: "22px 20px", height: "100%" }}>
                <div style={{
                  width: 42, height: 42, borderRadius: 12, display: "grid", placeItems: "center",
                  background: "radial-gradient(circle at 30% 30%, var(--accent-soft), var(--surface-2))",
                  color: "var(--accent-hi)",
                  border: "1px solid var(--accent-line)",
                  marginBottom: 16,
                  boxShadow: "0 4px 14px -6px var(--accent-glow)",
                }}>
                  <Icon name={t.icon} size={19} />
                </div>
                <div style={{ fontWeight: 650, fontSize: 15, marginBottom: 8, letterSpacing: "-0.018em" }}>{t.h}</div>
                <p className="muted" style={{ fontSize: 13, lineHeight: 1.58 }}>{t.t}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ============ PRODUCT GRID ============ */}
      <section className="container section" style={{ paddingTop: 76 }}>
        <Reveal className="row between ck-section-head" style={{ marginBottom: 32, alignItems: "flex-end", display: "flex" }}>
          <div>
            <div className="eyebrow" style={{ marginBottom: 10 }}>The catalog</div>
            <h2 className="display" style={{ fontSize: "calc(var(--ck-heading-size) * 0.9)" }}>Most wanted keys</h2>
          </div>
          <button className="btn btn-ghost" onClick={() => go("shop")}>
            View all products <Icon name="arrow" size={16} />
          </button>
        </Reveal>

        <div className="ck-home-products-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 }}>
          {(featured.length ? featured : products).map((p, i) => (
            <Reveal key={p.id} y={32} delay={(i % 4) * 75} style={{ height: "100%" }}>
              <ProductCard p={p} index={i} onOpen={openProduct} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ============ HOW IT WORKS ============ */}
      <section className="container section" style={{ paddingTop: 12 }}>
        <div className="card surface-grad" style={{ padding: "52px 48px", position: "relative", overflow: "hidden" }}>
          <div className="glow-violet" style={{ width: 400, height: 300, bottom: -150, left: -60, opacity: 0.38 }} />
          <div className="grid-lines" style={{
            position: "absolute", inset: 0,
            maskImage: "radial-gradient(80% 80% at 50% 50%, transparent 40%, #000 100%)",
            WebkitMaskImage: "radial-gradient(80% 80% at 50% 50%, transparent 40%, #000 100%)",
            opacity: 0.6,
          }} />
          <div style={{ position: "relative" }}>
            <Reveal>
              <div className="eyebrow" style={{ marginBottom: 10 }}>How it works</div>
              <h2 className="display" style={{ fontSize: "calc(var(--ck-heading-size) * 0.85)", marginBottom: 40 }}>Three steps to running.</h2>
            </Reveal>
            <div className="ck-home-steps-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 32 }}>
              {[
                { n: "01", h: "Pick your key",  t: "Choose a product and a duration - from a 1-day pass to lifetime access." },
                { n: "02", h: "Pay your way",   t: "Card, PayPal, crypto or Robux. Checkout takes under thirty seconds." },
                { n: "03", h: "Redeem & run",   t: "Your key appears instantly. Paste it into the loader and you're live." },
              ].map((s, i) => (
                <Reveal key={s.n} y={24} delay={i * 110}>
                  <div className="mono" style={{ fontSize: 12, color: "var(--accent-hi)", fontWeight: 600, marginBottom: 14, letterSpacing: "0.06em" }}>{s.n}</div>
                  <div style={{ fontWeight: 660, fontSize: 18, marginBottom: 10, letterSpacing: "-0.02em" }}>{s.h}</div>
                  <p className="muted" style={{ fontSize: 14, lineHeight: 1.6 }}>{s.t}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============ FAQ ============ */}
      {faqItems.length > 0 && (
        <section className="container section" style={{ paddingTop: 0, paddingBottom: 100 }}>
          <div className="ck-home-faq-grid" style={{ display: "grid", gridTemplateColumns: "0.8fr 1.2fr", gap: 52 }}>
            <Reveal>
              <div className="eyebrow" style={{ marginBottom: 10 }}>FAQ</div>
              <h2 className="display" style={{ fontSize: "calc(var(--ck-heading-size) * 0.85)" }}>Questions, answered.</h2>
              <p className="muted" style={{ fontSize: 14.5, marginTop: 16, lineHeight: 1.65, maxWidth: 280 }}>
                Still unsure? Our Discord is staffed around the clock and someone will reply in minutes.
              </p>
              <a
                href="https://discord.gg/UkkJ2UKZ6W"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost"
                style={{ marginTop: 22, textDecoration: "none" }}
              >
                <Icon name="headset" size={16} /> Join the Discord
              </a>
            </Reveal>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {faqItems.map((f, i) => (
                <Reveal key={i} y={18} delay={i * 55}>
                  <div
                    className="card"
                    style={{
                      padding: "0 20px", cursor: "pointer",
                      borderColor: openFaq === i ? "var(--border)" : "var(--border-soft)",
                      transition: "border-color 0.18s var(--ease)",
                    }}
                    onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                  >
                    <div className="row between" style={{ padding: "18px 0" }}>
                      <span style={{ fontWeight: 560, fontSize: 15 }}>{f.q}</span>
                      <Icon name={openFaq === i ? "minus" : "plus"} size={17} stroke={1.8} style={{ color: "var(--text-3)", flexShrink: 0, marginLeft: 12 }} />
                    </div>
                    {openFaq === i && (
                      <p className="muted fade-in" style={{ fontSize: 14, lineHeight: 1.65, paddingBottom: 18, marginTop: -4 }}>{f.a}</p>
                    )}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

    </div>
  );
}

/* Hero right panel - faux "key delivered" terminal */
function HeroPanel({ openProduct }) {
  const PRODUCTS = (window.CK?.PRODUCTS || []).filter((p) => p.visible !== false);
  const [copied, setCopied] = React.useState(false);
  const key = "CKZ-V8X2-7QF4-MNP9-2K1A";

  return (
    <div className="card" style={{
      padding: 0, overflow: "hidden",
      boxShadow: "var(--sh-lg), 0 0 0 1px oklch(0.635 0.19 285 / 0.08)",
      borderColor: "var(--border)",
    }}>
      {/* window chrome */}
      <div className="row between" style={{
        borderBottom: "1px solid var(--border-soft)",
        background: "radial-gradient(100% 100% at 50% 0%, oklch(0.185 0.008 274) 0%, oklch(0.155 0.007 274) 100%)",
        padding: "12px 16px",
      }}>
        <div className="row gap-sm">
          <span style={{ width: 9, height: 9, borderRadius: 50, background: "var(--down)", opacity: 0.7 }} />
          <span style={{ width: 9, height: 9, borderRadius: 50, background: "var(--warn)", opacity: 0.7 }} />
          <span style={{ width: 9, height: 9, borderRadius: 50, background: "var(--ok)", opacity: 0.7 }} />
        </div>
        <span className="mono" style={{ fontSize: 11.5, color: "var(--text-3)" }}>Convia · loader</span>
        <LogoMark size={18} />
      </div>

      <div style={{ padding: 22 }}>
        <div className="mono" style={{ fontSize: 12.5, lineHeight: 2, color: "var(--text-3)" }}>
          <div><span style={{ color: "var(--accent-hi)" }}>›</span> connecting to Convia…</div>
          <div><span style={{ color: "var(--ok)" }}>✓</span> payment confirmed · <span style={{ color: "var(--text-2)" }}>Velocity · 1 Month</span></div>
          <div><span style={{ color: "var(--ok)" }}>✓</span> key generated · <span style={{ color: "var(--text-2)" }}>ready to use</span></div>
        </div>

        <div className="row between" style={{
          marginTop: 18, padding: "14px 16px",
          borderRadius: "var(--r-sm)",
          background: "oklch(0.12 0.006 274)",
          border: "1px solid var(--border-soft)",
        }}>
          <div>
            <div className="eyebrow" style={{ fontSize: 9.5, marginBottom: 6 }}>Your key</div>
            <div className="mono" style={{ fontSize: 15, color: "var(--text)", letterSpacing: "0.05em" }}>{key}</div>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            style={{ width: 36, padding: 0, flexShrink: 0 }}
            onClick={() => { navigator.clipboard?.writeText(key); setCopied(true); setTimeout(() => setCopied(false), 1400); }}
            title="Copy key"
          >
            <Icon name={copied ? "check" : "copy"} size={15} style={{ color: copied ? "var(--ok)" : "var(--text-2)" }} />
          </button>
        </div>

        <div className="row between" style={{ marginTop: 16 }}>
          <span className="status ok"><span className="dot" /> Undetected · v8.4.1</span>
          <button
            className="btn btn-accent btn-sm"
            disabled={!PRODUCTS[0]}
            onClick={() => PRODUCTS[0] && openProduct(PRODUCTS[0])}
          >
            Get Velocity
          </button>
        </div>
      </div>
    </div>
  );
}

function PaymentIcon({ name, size = 17 }) {
  const s = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" };
  const F = (p) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">{p}</svg>;
  switch (name) {
    case "Card": return (
      <svg {...s}><rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20M6 15h3M15 15h3"/></svg>
    );
    case "PayPal": return F(<>
      <path opacity="0.35" d="M5.5 21L8.5 5H15c1.8 0 3 .6 3.5 1.8.4.9.3 2-.2 3.1C17.2 12.6 15.4 13 13 13h-2.5L9 21H5.5z"/>
      <path d="M8.5 17L11.5 3H17.5c1.8 0 3 .6 3.5 1.8.4.9.3 2-.2 3.1C19.7 11.6 17.9 12 15.5 12H13L11.5 17H8.5z"/>
    </>);
    case "Crypto": return (
      <svg {...s}><circle cx="12" cy="12" r="9"/><path d="M9.5 7.5H14c1.1 0 2 .9 2 2 0 1.1-.9 2-2 2H9.5V7.5z"/><path d="M9.5 11.5H14.5c1.1 0 2 .9 2 2 0 1.1-.9 2-2 2H9.5v-4z"/><path d="M8.5 6v2M8.5 16v2M11 6v2M11 16v2"/></svg>
    );
    case "Apple Pay": return F(<>
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.7 9.05 7.4c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.39-1.32 2.76-2.53 3.99z"/>
      <path d="M12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
    </>);
    case "Google Pay": return (
      <svg {...s}><path d="M21 12.3c0-.5-.04-1-.12-1.3H12v2.5h5.1c-.23 1.2-.9 2.2-1.9 2.9v2.4h3.1C20 17 21 14.9 21 12.3z"/><path d="M12 21c2.6 0 4.8-.86 6.4-2.34l-3.1-2.4c-.88.6-2 .94-3.3.94-2.5 0-4.7-1.7-5.5-4H3.3v2.5A9.96 9.96 0 0012 21z"/><path d="M6.5 13.2a6.02 6.02 0 010-3.8V6.9H3.3a10 10 0 000 9.8l3.2-2.5z"/><path d="M12 6.5c1.4 0 2.7.5 3.7 1.4l2.7-2.7A9.9 9.9 0 0012 3C8 3 4.5 4.9 2.9 7.9l3.2 2.5C7 8 9.4 6.5 12 6.5z"/></svg>
    );
    case "CashApp": return (
      <svg {...s}><path d="M12 2v2M12 20v2"/><path d="M7.5 8c0-1.7 1.3-3 3-3H15c1.1 0 2 .9 2 2 0 1.3-1 2.3-2.5 2.7L11 11c-1.5.4-2.5 1.4-2.5 2.8 0 1.5 1.2 2.7 2.7 2.7H15c1.3 0 2.5-.8 2.5-2.5"/></svg>
    );
    case "Robux": return (
      <svg {...s}><path d="M12 2l8.5 5v10L12 22l-8.5-5V7L12 2z"/><path d="M8.5 8H13c1.5 0 2.5 1 2.5 2.5S14.5 13 13 13l2.5 3H13L10.5 13V8"/></svg>
    );
    default: return null;
  }
}

function PaymentCarousel({ methods }) {
  const doubled = [...methods, ...methods];
  const dur = `${Math.max(methods.length * 3.2, 14)}s`;
  return (
    <div className="ck-payment-track" style={{ "--ck-marquee-dur": dur }}>
      {doubled.map((name, i) => (
        <div key={i} style={{
          display: "flex", alignItems: "center", gap: 8,
          padding: "0 26px",
          borderRight: "1px solid var(--border-soft)",
          height: 44, whiteSpace: "nowrap",
          color: "var(--text-3)",
        }}>
          <PaymentIcon name={name} />
          <span style={{ fontSize: 13, color: "var(--text-2)", fontWeight: 500, letterSpacing: "-0.01em" }}>{name}</span>
        </div>
      ))}
    </div>
  );
}

Object.assign(window, { Home });
