import React from 'react';

/* CheapKeyz — Maintenance & 404 pages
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
          CheapKeyz is down for scheduled maintenance. We’re pushing updates to keep every key undetected — this usually takes under an hour.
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
            <svg width="17" height="17" viewBox="0 0 127 96" fill="currentColor"><path d="M107.7 8.07A105 105 0 0 0 81.47 0a72 72 0 0 0-3.36 6.83 97.7 97.7 0 0 0-29.11 0A72 72 0 0 0 45.64 0 105.9 105.9 0 0 0 19.39 8.09C2.79 32.65-1.71 56.6.54 80.21A105.7 105.7 0 0 0 32.71 96.36a77.7 77.7 0 0 0 6.89-11.11 68 68 0 0 1-10.85-5.18c.91-.66 1.8-1.34 2.66-2a77 77 0 0 0 64.32 0c.87.71 1.76 1.39 2.66 2a68.7 68.7 0 0 1-10.87 5.22 77 77 0 0 0 6.89 11.1 105 105 0 0 0 32.18-16.14c2.64-27.38-4.51-51.11-18.9-72.17ZM42.45 65.69C36.18 65.69 31 60.55 31 53.88s5-11.8 11.47-11.8S54 47.16 53.89 53.88s-5.05 11.81-11.44 11.81Zm42.24 0c-6.28 0-11.44-5.14-11.44-11.81s5-11.8 11.44-11.8S96.23 47.16 96.12 53.88s-5.04 11.81-11.43 11.81Z"/></svg>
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
