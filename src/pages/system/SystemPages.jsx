import React from 'react';

/* CheapKeyz - Maintenance & 404 pages
   Full-screen states matching the CheapKeyz dark aesthetic.
*/

function Maintenance({ go }) {
  return (
    <section className="sys-page">
      <SysStyles />
      <div className="sys-glow" />
      <div className="sys-inner fade-in">
        <div className="sys-icon sys-icon-warn">
          <Icon name="bolt" size={30} />
        </div>
        <div className="sys-eyebrow">Status · Temporarily offline</div>
        <h1 className="sys-title">We’re tuning things up.</h1>
        <p className="sys-sub">
          CheapKeyz is down for scheduled maintenance. We’re pushing updates to keep every key undetected - this usually takes under an hour.
        </p>

        <div className="sys-card">
          <div className="sys-card-row">
            <span className="sys-card-l"><span className="sys-dot pulse" /> Maintenance in progress</span>
            <span className="sys-card-r mono">ETA ~45 min</span>
          </div>
          <div className="sys-bar"><div className="sys-bar-fill" style={{ width: "62%" }} /></div>
          <div className="sys-card-foot mono">Updating product status · 62%</div>
        </div>

        <div className="sys-actions">
          <a className="btn btn-accent" href="https://discord.gg/cheapkeyz" target="_blank" rel="noopener noreferrer">
<Icon name="discord" size={17} />
            Get live updates on Discord
          </a>
          <button className="btn btn-outline" onClick={() => go("home")}>Try again</button>
        </div>

        <div className="sys-foot mono">CheapKeyz · For educational use. Play responsibly.</div>
      </div>
    </section>
  );
}

function NotFound({ go }) {
  return (
    <section className="sys-page">
      <SysStyles />
      <div className="sys-glow" />
      <div className="sys-inner fade-in">
        <div className="sys-404">404</div>
        <div className="sys-eyebrow">Error · Page not found</div>
        <h1 className="sys-title">This key doesn’t unlock anything.</h1>
        <p className="sys-sub">
          The page you’re looking for moved, expired, or never existed. Let’s get you back to something that works.
        </p>

        <div className="sys-links">
          {[
            { label: "Home", r: "home", ic: "grid" },
            { label: "Shop", r: "shop", ic: "cart" },
            { label: "Status", r: "status", ic: "bolt" },
            { label: "Account", r: "account", ic: "user" },
          ].map((l) => (
            <button key={l.r} className="sys-link" onClick={() => go(l.r)}>
              <Icon name={l.ic} size={16} /> {l.label}
            </button>
          ))}
        </div>

        <div className="sys-actions">
          <button className="btn btn-accent" onClick={() => go("home")}><Icon name="arrow" size={15} style={{ transform: "rotate(180deg)" }} /> Back to home</button>
          <button className="btn btn-outline" onClick={() => go("shop")}>Browse keys</button>
        </div>

        <div className="sys-foot mono">CheapKeyz · Error code 404</div>
      </div>
    </section>
  );
}

function SysStyles() {
  return (
    <style>{`
      .sys-page { position: relative; min-height: 100vh; display: grid; place-items: center; padding: 60px 24px; overflow: hidden; }
      .sys-glow { position: absolute; inset: 0; pointer-events: none; background:
        radial-gradient(50% 40% at 50% 0%, var(--accent-soft) 0%, transparent 60%),
        radial-gradient(40% 50% at 90% 100%, oklch(0.55 0.16 230 / 0.1) 0%, transparent 55%); }
      .sys-glow::after { content: ""; position: absolute; inset: 0; background-image: radial-gradient(oklch(1 0 0 / 0.03) 1px, transparent 1px); background-size: 26px 26px; }
      .sys-inner { position: relative; max-width: 560px; text-align: center; }
      .sys-icon { width: 72px; height: 72px; border-radius: 22px; display: grid; place-items: center; margin: 0 auto 26px; border: 1px solid var(--border); }
      .sys-icon-warn { color: var(--warn); background: var(--warn-bg); box-shadow: 0 14px 40px -14px oklch(0.8 0.16 80 / 0.5); }
      .sys-404 { font-family: var(--mono); font-size: 96px; font-weight: 700; letter-spacing: -0.05em; line-height: 1;
        background: linear-gradient(180deg, var(--text) 20%, var(--accent-hi) 120%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; margin-bottom: 14px; }
      .sys-eyebrow { font-family: var(--mono); font-size: 11.5px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--accent-hi); margin-bottom: 14px; }
      .sys-title { font-size: 34px; font-weight: 700; letter-spacing: -0.035em; line-height: 1.1; margin-bottom: 14px; text-wrap: balance; }
      .sys-sub { font-size: 15px; color: var(--text-2); line-height: 1.6; max-width: 440px; margin: 0 auto 30px; text-wrap: pretty; }

      .sys-card { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); padding: 18px 20px; margin-bottom: 28px; text-align: left; }
      .sys-card-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
      .sys-card-l { display: inline-flex; align-items: center; gap: 9px; font-size: 13.5px; font-weight: 500; }
      .sys-card-r { font-size: 12.5px; color: var(--text-3); }
      .sys-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--warn); }
      .sys-dot.pulse { animation: sysPulse 1.6s var(--ease) infinite; }
      @keyframes sysPulse { 0%,100% { opacity: 1; box-shadow: 0 0 0 0 oklch(0.8 0.16 80 / 0.5); } 50% { opacity: 0.6; box-shadow: 0 0 0 6px oklch(0.8 0.16 80 / 0); } }
      .sys-bar { height: 7px; border-radius: 4px; background: var(--surface-3); overflow: hidden; }
      .sys-bar-fill { height: 100%; border-radius: 4px; background: linear-gradient(90deg, var(--warn), var(--accent-hi)); transition: width 0.5s var(--ease); }
      .sys-card-foot { font-size: 11.5px; color: var(--text-4); margin-top: 10px; }

      .sys-links { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin-bottom: 28px; }
      .sys-link { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: var(--r-pill); border: 1px solid var(--border); background: var(--surface); color: var(--text-2); font-size: 13.5px; font-weight: 500; transition: all 0.16s var(--ease); }
      .sys-link:hover { border-color: var(--accent-line); color: var(--accent-hi); background: var(--accent-soft); transform: translateY(-1px); }
      .sys-link svg { color: var(--text-3); transition: color 0.16s; }
      .sys-link:hover svg { color: var(--accent-hi); }

      .sys-actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-bottom: 34px; }
      .sys-foot { font-size: 11.5px; color: var(--text-4); }
    `}</style>
  );
}

Object.assign(window, { Maintenance, NotFound });
