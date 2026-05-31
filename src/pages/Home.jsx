import React from 'react';

/* CheapKeyz — Home screen */
function Home({ go, openProduct, addToCart }) {
  const { PRODUCTS, PAYMENTS, FAQ } = window.CK;
  const featured = PRODUCTS.filter((p) => ["velocity", "cipher", "halo", "aurora", "nebula", "zenith", "vortex", "quantum"].includes(p.id));
  const flagship = PRODUCTS[0];
  const [openFaq, setOpenFaq] = React.useState(0);

  const stats = [
  { n: "180K+", l: "Keys delivered" },
  { n: "42K+", l: "Customers" },
  { n: "4.8/5", l: "Trustpilot" },
  { n: "<10s", l: "Avg delivery" }];

  const trust = [
  { icon: "bolt", h: "Instant delivery", t: "Your key appears on-screen the second payment clears — no waiting, no manual steps." },
  { icon: "shield", h: "Live undetect status", t: "Every product shows a real status badge. We pause sales the moment a patch drops." },
  { icon: "refresh", h: "Free replacements", t: "If a product goes down inside your key window, your time is credited back automatically." },
  { icon: "headset", h: "Real support", t: "A staffed Discord and ticket desk that answers in minutes, not days." }];


  return (
    <div className="fade-in">
      {/* ============ HERO ============ */}
      <section style={{ position: "relative", overflow: "hidden", paddingTop: 70, paddingBottom: 90 }}>
        <div className="grid-lines" style={{ position: "absolute", inset: 0, maskImage: "radial-gradient(120% 90% at 70% 0%, #000 0%, transparent 75%)", WebkitMaskImage: "radial-gradient(120% 90% at 70% 0%, #000 0%, transparent 75%)" }} />
        <div className="glow-violet" style={{ width: 620, height: 420, top: -160, right: -80, opacity: 0.5 }} />
        <div className="container" style={{ position: "relative", display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: 48, alignItems: "center" }}>
          {/* left */}
          <div className="fade-up">
            <div className="row gap-sm" style={{ marginBottom: 22 }}>
              <span className="badge badge-accent"><Sparkle size={11} color="var(--accent-hi)" /> Trusted by 42,000+ players</span>
              <span className="status ok" style={{ fontSize: 12.5 }}><span className="dot" /> All systems operational</span>
            </div>
            <h1 className="display" style={{ fontSize: "clamp(42px, 5.4vw, 70px)" }}>
              Premium Roblox keys.<br />
              <span style={{ color: "var(--text-3)" }}>Delivered in </span>
              <span style={{ color: "var(--accent-hi)" }}>seconds.</span>
            </h1>
            <p className="muted" style={{ fontSize: 17, lineHeight: 1.6, marginTop: 20, maxWidth: 500 }}>
              The cleanest marketplace for undetected executors, key systems and script hubs.
              Buy a key, get it instantly, and start running scripts in under a minute.
            </p>
            <div className="row" style={{ gap: 12, marginTop: 30 }}>
              <button className="btn btn-accent btn-lg" onClick={() => go("shop")}>Browse the shop <Icon name="arrow" size={17} /></button>
              <button className="btn btn-outline btn-lg" disabled={!flagship} onClick={() => flagship && openProduct(flagship)}>See the flagship</button>
            </div>
            <div className="row" style={{ gap: 0, marginTop: 44 }}>
              {stats.map((s, i) =>
              <div key={s.l} style={{ paddingRight: 28, marginRight: 28, borderRight: i < stats.length - 1 ? "1px solid var(--border-soft)" : "none" }}>
                  <div className="mono" style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.02em" }}>{s.n}</div>
                  <div className="faint" style={{ fontSize: 12.5, marginTop: 2 }}>{s.l}</div>
                </div>
              )}
            </div>
          </div>

          {/* right — floating featured card / terminal vibe */}
          <div className="fade-up" style={{ position: "relative" }}>
            <HeroPanel openProduct={openProduct} />
          </div>
        </div>

        {/* payments strip */}
        <div className="container" style={{ marginTop: 64 }}>
          <Reveal className="row" style={{ gap: 24, justifyContent: "center", flexWrap: "wrap", display: "flex" }}>
            <span className="eyebrow">30+ payment methods</span>
            {PAYMENTS.map((m) =>
            <span key={m} className="mono" style={{ fontSize: 13, color: "var(--text-3)" }}>{m}</span>
            )}
          </Reveal>
        </div>
      </section>

      {/* ============ TRUST ROW ============ */}
      <section className="container" style={{ paddingBottom: 30 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
          {trust.map((t, i) =>
          <Reveal key={t.h} y={26} delay={i * 80} style={{ height: "100%" }}>
            <div className="card" style={{ padding: 22, height: "100%" }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, display: "grid", placeItems: "center", background: "var(--accent-soft)", color: "var(--accent-hi)", border: "1px solid var(--accent-line)" }}>
                <Icon name={t.icon} size={19} />
              </div>
              <div style={{ fontWeight: 600, fontSize: 15, marginTop: 16 }}>{t.h}</div>
              <p className="muted" style={{ fontSize: 13, lineHeight: 1.55, marginTop: 7 }}>{t.t}</p>
            </div>
          </Reveal>
          )}
        </div>
      </section>

      {/* ============ PRODUCT GRID ============ */}
      <section className="container section" style={{ paddingTop: 70 }}>
        <Reveal className="row between" style={{ marginBottom: 30, alignItems: "flex-end", display: "flex" }}>
          <div>
            <div className="eyebrow" style={{ marginBottom: 10 }}>The catalog</div>
            <h2 className="display" style={{ fontSize: 34 }}>Most wanted keys</h2>
          </div>
          <button className="btn btn-ghost" onClick={() => go("shop")}>View all products <Icon name="arrow" size={16} /></button>
        </Reveal>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
          {(featured.length ? featured : PRODUCTS).map((p, i) =>
          <Reveal key={p.id} y={30} delay={(i % 4) * 75} style={{ height: "100%" }}>
            <ProductCard p={p} index={i} onOpen={openProduct} onAdd={addToCart} />
          </Reveal>
          )}
        </div>
      </section>

      {/* ============ HOW IT WORKS ============ */}
      <section className="container section" style={{ paddingTop: 10 }}>
        <div className="card surface-grad" style={{ padding: "48px 44px", position: "relative", overflow: "hidden" }}>
          <div className="glow-violet" style={{ width: 380, height: 280, bottom: -140, left: -60, opacity: 0.4 }} />
          <div style={{ position: "relative" }}>
            <Reveal>
              <div className="eyebrow" style={{ marginBottom: 10 }}>How it works</div>
              <h2 className="display" style={{ fontSize: 32, marginBottom: 36 }}>Three steps to running.</h2>
            </Reveal>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 28 }}>
              {[
              { n: "01", h: "Pick your key", t: "Choose a product and a duration — from a 1-day pass to lifetime access." },
              { n: "02", h: "Pay your way", t: "Card, PayPal, crypto or Robux. Checkout takes under thirty seconds." },
              { n: "03", h: "Redeem & run", t: "Your key appears instantly. Paste it into the loader and you're live." }].
              map((s, i) =>
              <Reveal key={s.n} y={24} delay={i * 110}>
                  <div className="mono" style={{ fontSize: 13, color: "var(--accent-hi)", fontWeight: 600 }}>{s.n}</div>
                  <div style={{ fontWeight: 600, fontSize: 18, marginTop: 12 }}>{s.h}</div>
                  <p className="muted" style={{ fontSize: 14, lineHeight: 1.55, marginTop: 8 }}>{s.t}</p>
                </Reveal>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ============ FAQ ============ */}
      <section className="container section" style={{ paddingTop: 0, paddingBottom: 90 }}>
        <div style={{ display: "grid", gridTemplateColumns: "0.8fr 1.2fr", gap: 48 }}>
          <Reveal>
            <div className="eyebrow" style={{ marginBottom: 10 }}>FAQ</div>
            <h2 className="display" style={{ fontSize: 32 }}>Questions, answered.</h2>
            <p className="muted" style={{ fontSize: 14.5, marginTop: 14, lineHeight: 1.6 }}>
              Still unsure? Our Discord is staffed around the clock.
            </p>
            <button className="btn btn-ghost" style={{ marginTop: 18 }} onClick={() => go("shop")}>
              <Icon name="headset" size={16} /> Join the Discord
            </button>
          </Reveal>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {FAQ.map((f, i) =>
            <Reveal key={i} y={18} delay={i * 55}>
              <div className="card" style={{ padding: "0 20px", cursor: "pointer", borderColor: openFaq === i ? "var(--border-strong)" : "var(--border-soft)" }}
              onClick={() => setOpenFaq(openFaq === i ? -1 : i)}>
                <div className="row between" style={{ padding: "18px 0" }}>
                  <span style={{ fontWeight: 540, fontSize: 15 }}>{f.q}</span>
                  <Icon name={openFaq === i ? "minus" : "plus"} size={17} stroke={1.8} style={{ color: "var(--text-3)" }} />
                </div>
                {openFaq === i &&
              <p className="muted fade-in" style={{ fontSize: 14, lineHeight: 1.6, paddingBottom: 18, marginTop: -4 }}>{f.a}</p>
              }
              </div>
            </Reveal>
            )}
          </div>
        </div>
      </section>
    </div>);

}

/* hero right panel — a faux "key delivered" terminal */
function HeroPanel({ openProduct }) {
  const { PRODUCTS } = window.CK;
  const [copied, setCopied] = React.useState(false);
  const key = "CKZ-V8X2-7QF4-MNP9-2K1A";
  return (
    <div className="card" style={{ padding: 0, overflow: "hidden", boxShadow: "var(--sh-lg)", borderColor: "var(--border)" }}>
      {/* window bar */}
      <div className="row between" style={{ borderBottom: "1px solid var(--border-soft)", background: "oklch(0.16 0.007 274)", padding: "12px 16px" }}>
        <div className="row gap-sm">
          <span style={{ width: 9, height: 9, borderRadius: 50, background: "var(--down)", opacity: 0.7 }} />
          <span style={{ width: 9, height: 9, borderRadius: 50, background: "var(--warn)", opacity: 0.7 }} />
          <span style={{ width: 9, height: 9, borderRadius: 50, background: "var(--ok)", opacity: 0.7 }} />
        </div>
        <span className="mono" style={{ fontSize: 11.5, color: "var(--text-3)" }}>cheapkeyz · loader</span>
        <LogoMark size={18} />
      </div>
      <div style={{ padding: 20 }}>
        <div className="mono" style={{ fontSize: 12.5, lineHeight: 1.9, color: "var(--text-3)" }}>
          <div><span style={{ color: "var(--accent-hi)" }}>›</span> connecting to cheapkeyz…</div>
          <div><span style={{ color: "var(--ok)" }}>✓</span> payment confirmed · <span style={{ color: "var(--text-2)" }}>Velocity · 1 Month</span></div>
          <div><span style={{ color: "var(--ok)" }}>✓</span> key generated</div>
        </div>
        {/* key block */}
        <div className="row between" style={{ marginTop: 16, padding: "14px 16px", borderRadius: "var(--r-sm)", background: "oklch(0.13 0.006 274)", border: "1px solid var(--border)" }}>
          <div>
            <div className="eyebrow" style={{ fontSize: 10, marginBottom: 5 }}>Your key</div>
            <div className="mono" style={{ fontSize: 14.5, color: "var(--text)", letterSpacing: "0.04em" }}>{key}</div>
          </div>
          <button className="btn btn-ghost btn-sm" style={{ width: 36, padding: 0 }}
          onClick={() => {navigator.clipboard?.writeText(key);setCopied(true);setTimeout(() => setCopied(false), 1400);}}>
            <Icon name={copied ? "check" : "copy"} size={15} style={{ color: copied ? "var(--ok)" : "var(--text-2)" }} />
          </button>
        </div>
        <div className="row between" style={{ marginTop: 16 }}>
          <span className="status ok"><span className="dot" /> Undetected · v8.4.1</span>
          <button className="btn btn-accent btn-sm" disabled={!PRODUCTS[0]} onClick={() => PRODUCTS[0] && openProduct(PRODUCTS[0])}>Get Velocity</button>
        </div>
      </div>
    </div>);

}

Object.assign(window, { Home });
