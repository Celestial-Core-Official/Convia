import React from 'react';

/* CheapKeyz - Account (public customer dashboard)
   Hub for the signed-in customer: licenses/keys, purchase history,
   their support tickets, and profile/settings. No wallet - purchases
   redirect off-site. Data comes from the live CheapKeyz store.
*/

function Account({ go, isLoggedIn, loginWithDiscord }) {
  const [tab, setTab] = React.useState("keys");
  const [revealed, setRevealed] = React.useState({});
  const [copied, setCopied] = React.useState(null);
  const [composing, setComposing] = React.useState(false);
  const a = {
    user: { name: "Guest", handle: "Not signed in", tier: "MEMBER", since: "", days: 0, hue: 285, ...(window.CK?.ACCOUNT?.user || {}) },
    stats: { activeKeys: 0, purchases: 0, tickets: 0, ...(window.CK?.ACCOUNT?.stats || {}) },
    keys: window.CK?.ACCOUNT?.keys || [],
    purchases: window.CK?.ACCOUNT?.purchases || [],
    tickets: window.CK?.ACCOUNT?.tickets || [],
  };

  if (!isLoggedIn) {
    return (
      <section style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 20px" }}>
        <style>{`
          .acc-login-box { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-xl); padding: 52px 36px; text-align: center; max-width: 420px; width: 100%; box-shadow: var(--sh-lg); }
          .acc-login-title { font-size: 26px; font-weight: 700; margin-bottom: 10px; letter-spacing: -0.03em; }
          .acc-login-sub { color: var(--text-2); margin-bottom: 32px; font-size: 14px; line-height: 1.65; }
          .acc-discord-btn { display: inline-flex; align-items: center; justify-content: center; gap: 10px; padding: 14px 28px; background: #5865F2; color: white; border: none; border-radius: var(--r-sm); font-weight: 600; cursor: pointer; transition: all 0.2s var(--ease); font-size: 14.5px; width: 100%; margin-bottom: 12px; box-shadow: 0 4px 14px -4px rgba(88,101,242,0.5); }
          .acc-discord-btn:hover { background: #4752C4; transform: translateY(-1px); }
          .acc-back-btn { padding: 12px 20px; background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--r-sm); color: var(--text-3); cursor: pointer; font-weight: 500; transition: all 0.2s var(--ease); width: 100%; font-size: 14px; }
          .acc-back-btn:hover { background: var(--surface-3); border-color: var(--border-strong); color: var(--text); }
        `}</style>
        <div className="acc-login-box fade-in">
          <div style={{ display: "grid", placeItems: "center", marginBottom: 28 }}><LogoMark size={34} /></div>
          <div className="acc-login-title">Sign in to view your account</div>
          <div className="acc-login-sub">Log in with Discord to access your keys, purchases, and support tickets.</div>
          <button className="acc-discord-btn" onClick={loginWithDiscord}>
<Icon name="discord" size={20} />
            Continue with Discord
          </button>
          <button className="acc-back-btn" onClick={() => go("home")}>← Back to store</button>
        </div>
      </section>
    );
  }

  const copyKey = (k, i) => navigator.clipboard?.writeText(k).then(() => { setCopied(i); setTimeout(() => setCopied(null), 1400); });
  const grad = (h) => `linear-gradient(150deg, oklch(0.64 0.19 ${h}), oklch(0.46 0.16 ${h}))`;

  const tabs = [
    { id: "keys", label: "My Keys", icon: "key", count: a.stats.activeKeys },
    { id: "purchases", label: "Purchases", icon: "history", count: a.purchases.length },
    { id: "support", label: "Support", icon: "headset", count: a.tickets.filter(t => t.status === "open").length || null },
    { id: "settings", label: "Settings", icon: "user" },
  ];

  return (
    <section className="acc">
      <style>{`
        .acc { width: 100%; max-width: 1080px; margin: 0 auto; padding: 36px 28px 90px; }

        /* hero */
        .acc-hero { position: relative; border-radius: var(--r-xl); overflow: hidden; border: 1px solid var(--border); }
        .acc-hero-bg { position: absolute; inset: 0; background:
          radial-gradient(140% 120% at 0% 0%, var(--accent-soft) 0%, transparent 42%),
          radial-gradient(120% 130% at 100% 0%, oklch(0.62 0.16 230 / 0.14) 0%, transparent 45%),
          oklch(0.165 0.007 274); }
        .acc-hero-bg::after { content: ""; position: absolute; inset: 0; background-image: radial-gradient(oklch(1 0 0 / 0.04) 1px, transparent 1px); background-size: 22px 22px; }
        .acc-hero-in { position: relative; padding: 30px 32px; display: flex; align-items: center; gap: 24px; flex-wrap: wrap; }
        .acc-av { width: 88px; height: 88px; border-radius: 26px; display: grid; place-items: center; font-weight: 700; font-size: 34px; color: #fff; flex-shrink: 0; border: 1px solid var(--border-strong); box-shadow: 0 14px 40px -12px var(--accent-glow); }
        .acc-id { min-width: 0; }
        .acc-name { font-size: 26px; font-weight: 700; letter-spacing: -0.035em; }
        .acc-handle { font-family: var(--mono); font-size: 12.5px; color: var(--text-3); margin-top: 5px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .acc-discord-dot { display: inline-flex; align-items: center; gap: 6px; color: #a8b1ff; }
        .acc-stats { margin-left: auto; display: flex; gap: 10px; flex-wrap: wrap; }
        .acc-stat { padding: 14px 20px; border-radius: var(--r); background: oklch(0.135 0.006 274 / 0.6); border: 1px solid var(--border-soft); text-align: center; min-width: 92px; }
        .acc-stat-v { font-family: var(--mono); font-size: 23px; font-weight: 600; letter-spacing: -0.02em; }
        .acc-stat-l { font-size: 11px; color: var(--text-3); margin-top: 3px; }

        /* tabs */
        .acc-tabs { display: flex; gap: 4px; margin: 26px 0 24px; border-bottom: 1px solid var(--border-soft); overflow-x: auto; }
        .acc-tab { display: flex; align-items: center; gap: 9px; padding: 13px 16px; font-size: 14px; font-weight: 500; color: var(--text-3); border-bottom: 2px solid transparent; transition: all 0.16s var(--ease); white-space: nowrap; }
        .acc-tab:hover { color: var(--text-2); }
        .acc-tab.active { color: var(--text); border-bottom-color: var(--accent); }
        .acc-tab.active svg { color: var(--accent-hi); }
        .acc-tab-ct { font-family: var(--mono); font-size: 10.5px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; display: grid; place-items: center; background: var(--surface-2); color: var(--text-2); }
        .acc-tab.active .acc-tab-ct { background: var(--accent-soft); color: var(--accent-hi); }

        .acc-head { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-bottom: 16px; flex-wrap: wrap; }
        .acc-h2 { font-size: 17px; font-weight: 600; letter-spacing: -0.02em; }

        /* key cards */
        .acc-keys { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .acc-key { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); padding: 20px; transition: all 0.18s var(--ease); display: flex; flex-direction: column; gap: 15px; }
        .acc-key:hover { border-color: var(--border); }
        .acc-key.expired { opacity: 0.62; }
        .acc-key-top { display: flex; align-items: flex-start; gap: 13px; }
        .acc-key-ic { width: 46px; height: 46px; border-radius: 13px; display: grid; place-items: center; background: radial-gradient(120% 120% at 30% 10%, var(--accent-soft), var(--surface-2)); border: 1px solid var(--border); flex-shrink: 0; }
        .acc-key-name { font-weight: 600; font-size: 16.5px; letter-spacing: -0.02em; }
        .acc-key-tier { font-size: 12px; color: var(--text-3); margin-top: 1px; }
        .acc-chips { display: flex; gap: 6px; flex-wrap: wrap; }
        .acc-chip { font-family: var(--mono); font-size: 11px; color: var(--text-2); padding: 4px 9px; border-radius: var(--r-pill); background: var(--surface-2); border: 1px solid var(--border-soft); }

        /* progress */
        .acc-prog-row { display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; margin-bottom: 7px; }
        .acc-prog-left { color: var(--text-3); font-family: var(--mono); }
        .acc-prog-track { height: 6px; border-radius: 3px; background: var(--surface-3); overflow: hidden; }
        .acc-prog-fill { height: 100%; border-radius: 3px; transition: width 0.4s var(--ease); }

        /* key string */
        .acc-keystr { display: flex; align-items: center; gap: 8px; }
        .acc-keystr-box { flex: 1; min-width: 0; font-family: var(--mono); font-size: 13px; letter-spacing: 0.03em; padding: 10px 13px; border-radius: var(--r-sm); background: var(--bg); border: 1px solid var(--border-soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; user-select: all; }
        .acc-keystr-box .dots { color: var(--text-4); letter-spacing: 0.16em; }
        .acc-mini { width: 38px; height: 38px; flex-shrink: 0; display: grid; place-items: center; border-radius: var(--r-sm); border: 1px solid var(--border); background: var(--surface-2); color: var(--text-2); transition: all 0.15s var(--ease); }
        .acc-mini:hover { background: var(--surface-3); color: var(--text); border-color: var(--border-strong); }
        .acc-key-foot { display: flex; align-items: center; gap: 10px; padding-top: 4px; }
        .acc-key-hwid { font-family: var(--mono); font-size: 11px; color: var(--text-4); margin-left: auto; }

        /* purchases table */
        .acc-table-wrap { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); overflow: hidden; }
        .acc-table { width: 100%; border-collapse: collapse; }
        .acc-table th { text-align: left; font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--text-3); font-weight: 500; padding: 15px 18px; background: var(--surface-2); border-bottom: 1px solid var(--border-soft); }
        .acc-table td { padding: 16px 18px; border-bottom: 1px solid var(--border-soft); font-size: 13.5px; }
        .acc-table tr:last-child td { border-bottom: none; }
        .acc-table tbody tr { transition: background 0.14s; }
        .acc-table tbody tr:hover { background: var(--surface-2); }
        .acc-recpt { display: inline-flex; align-items: center; gap: 5px; color: var(--text-3); font-size: 12.5px; transition: color 0.15s; }
        .acc-recpt:hover { color: var(--accent-hi); }
        .o-done { color: var(--ok); } .o-refund { color: var(--text-3); }

        /* support */
        .acc-tickets { display: flex; flex-direction: column; gap: 12px; }
        .acc-ticket { display: flex; align-items: center; gap: 15px; background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); padding: 18px 20px; transition: all 0.16s var(--ease); cursor: pointer; }
        .acc-ticket:hover { border-color: var(--border); transform: translateX(2px); }
        .acc-ticket-ic { width: 42px; height: 42px; border-radius: 12px; display: grid; place-items: center; flex-shrink: 0; }
        .acc-ticket-mid { flex: 1; min-width: 0; }
        .acc-ticket-subj { font-weight: 600; font-size: 14.5px; }
        .acc-ticket-prev { font-size: 12.5px; color: var(--text-3); margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .acc-ticket-meta { text-align: right; flex-shrink: 0; }
        .acc-ticket-time { font-family: var(--mono); font-size: 11px; color: var(--text-4); margin-top: 6px; }
        .acc-compose { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); padding: 20px; margin-bottom: 14px; }
        .acc-compose textarea { width: 100%; min-height: 90px; resize: vertical; padding: 12px 14px; background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--r-sm); color: var(--text); font-family: inherit; font-size: 13.5px; line-height: 1.5; }
        .acc-compose textarea:focus, .acc-compose input:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
        .acc-compose input { width: 100%; padding: 11px 14px; background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--r-sm); color: var(--text); font-family: inherit; font-size: 13.5px; margin-bottom: 12px; }

        /* settings */
        .acc-settings { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .acc-set-card { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); padding: 22px; }
        .acc-set-card.full { grid-column: 1 / -1; }
        .acc-set-head { display: flex; align-items: center; gap: 11px; margin-bottom: 18px; }
        .acc-set-ic { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; background: var(--surface-2); border: 1px solid var(--border-soft); color: var(--accent-hi); }
        .acc-set-title { font-size: 14.5px; font-weight: 600; }
        .acc-field { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 0; border-bottom: 1px solid var(--border-soft); }
        .acc-field:last-child { border-bottom: none; }
        .acc-field-l { font-size: 13px; color: var(--text-3); }
        .acc-field-v { font-size: 13.5px; font-weight: 500; }
        .acc-discord-card { display: flex; align-items: center; gap: 14px; padding: 16px; border-radius: var(--r); background: linear-gradient(120deg, oklch(0.42 0.13 274 / 0.22), var(--surface-2)); border: 1px solid oklch(0.55 0.16 274 / 0.3); }
        .acc-discord-av { width: 44px; height: 44px; border-radius: 12px; background: #5865F2; display: grid; place-items: center; color: #fff; flex-shrink: 0; }
        .acc-toggle { width: 46px; height: 26px; border-radius: 13px; background: var(--surface-3); border: 1px solid var(--border); position: relative; cursor: pointer; transition: all 0.18s var(--ease); flex-shrink: 0; }
        .acc-toggle.on { background: var(--accent-soft); border-color: var(--accent-line); }
        .acc-toggle::after { content: ""; position: absolute; width: 20px; height: 20px; border-radius: 50%; top: 2px; left: 2px; background: var(--text-3); transition: all 0.18s var(--ease); }
        .acc-toggle.on::after { left: 22px; background: var(--accent-hi); }

        @media (max-width: 760px) {
          .acc-stats { margin-left: 0; width: 100%; }
          .acc-keys, .acc-settings { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* HERO */}
      <div className="acc-hero fade-in">
        <div className="acc-hero-bg" />
        <div className="acc-hero-in">
          <div className="acc-av" style={{ background: grad(a.user.hue) }}>{a.user.name[0].toUpperCase()}</div>
          <div className="acc-id">
            <div className="row gap-sm" style={{ flexWrap: "wrap" }}>
              <span className="acc-name">{a.user.name}</span>
              <span className="badge badge-accent">{a.user.tier}</span>
            </div>
            <div className="acc-handle">
              <span className="acc-discord-dot">
<Icon name="discord" size={13} />
                {a.user.handle}
              </span>
              <span style={{ color: "var(--text-4)" }}>·</span>
              <span>Member since {a.user.since}</span>
            </div>
          </div>
          <div className="acc-stats">
            <div className="acc-stat"><div className="acc-stat-v" style={{ color: "var(--accent-hi)" }}>{a.stats.activeKeys}</div><div className="acc-stat-l">Active keys</div></div>
            <div className="acc-stat"><div className="acc-stat-v">{a.stats.purchases}</div><div className="acc-stat-l">Purchases</div></div>
            <div className="acc-stat"><div className="acc-stat-v">{a.user.days}</div><div className="acc-stat-l">Days member</div></div>
          </div>
        </div>
      </div>

      {/* TABS */}
      <div className="acc-tabs">
        {tabs.map((t) => (
          <button key={t.id} className={`acc-tab ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} size={16} /> {t.label}
            {t.count != null && <span className="acc-tab-ct">{t.count}</span>}
          </button>
        ))}
      </div>

      {/* MY KEYS */}
      {tab === "keys" && (
        <div className="fade-in">
          <div className="acc-head">
            <h2 className="acc-h2">Your licenses</h2>
            <button className="btn btn-accent btn-sm" onClick={() => go("shop")}><Icon name="plus" size={15} /> Get more keys</button>
          </div>
          <div className="acc-keys">
            {a.keys.map((k, i) => {
              const pct = Math.round((k.daysLeft / k.daysTotal) * 100);
              const barColor = k.status === "ok" ? "var(--ok)" : k.status === "warn" ? "var(--warn)" : "var(--down)";
              return (
                <Reveal key={i} y={24} delay={i * 80} style={{ height: "100%" }}>
                <div className={`acc-key ${k.status === "down" ? "expired" : ""}`}>
                  <div className="acc-key-top">
                    <div className="acc-key-ic"><Icon name="key" size={20} /></div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="row between" style={{ alignItems: "flex-start", gap: 8 }}>
                        <div>
                          <div className="acc-key-name">{k.product}</div>
                          <div className="acc-key-tier">{k.tier} · {k.plan}</div>
                        </div>
                        <StatusBadge status={k.status} label={k.statusLabel} />
                      </div>
                    </div>
                  </div>

                  <div className="acc-chips">
                    {k.platform.map((p) => <span key={p} className="acc-chip">{p}</span>)}
                    <span className="acc-chip">{k.hwid}</span>
                  </div>

                  <div>
                    <div className="acc-prog-row">
                      <span className="acc-prog-left">{k.status === "down" ? "Expired" : `${k.daysLeft} of ${k.daysTotal} days left`}</span>
                      <span style={{ color: barColor, fontFamily: "var(--mono)", fontWeight: 600 }}>{pct}%</span>
                    </div>
                    <div className="acc-prog-track"><div className="acc-prog-fill" style={{ width: pct + "%", background: barColor }} /></div>
                  </div>

                  <div className="acc-keystr">
                    <div className="acc-keystr-box">{revealed[i] ? k.key : <span className="dots">••••-••••-••••-••••-••••</span>}</div>
                    <button className="acc-mini" title={revealed[i] ? "Hide" : "Reveal"} onClick={() => setRevealed((r) => ({ ...r, [i]: !r[i] }))}><Icon name={revealed[i] ? "minus" : "plus"} size={16} /></button>
                    <button className="acc-mini" title="Copy" onClick={() => copyKey(k.key, i)} style={copied === i ? { borderColor: "var(--accent)", color: "var(--accent-hi)" } : null}><Icon name={copied === i ? "check" : "copy"} size={16} /></button>
                  </div>

                  <div className="acc-key-foot">
                    {k.status === "down"
                      ? <button className="btn btn-ghost btn-sm" onClick={() => go("shop")}><Icon name="refresh" size={14} /> Renew</button>
                      : <a className="btn btn-ghost btn-sm" href="https://discord.gg/cheapkeyz" target="_blank" rel="noopener noreferrer"><Icon name="download" size={14} /> Download</a>}
                    <span className="acc-key-hwid">#{k.key.split("-")[0]}</span>
                  </div>
                </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      )}

      {/* PURCHASES */}
      {tab === "purchases" && (
        <div className="fade-in">
          <div className="acc-head">
            <h2 className="acc-h2">Purchase history</h2>
            <span className="faint" style={{ fontSize: 12.5 }}>Receipts are emailed & available on the payment provider.</span>
          </div>
          <Reveal>
          <div className="acc-table-wrap">
            <table className="acc-table">
              <thead><tr><th>Order</th><th>Date</th><th>Product</th><th>Method</th><th style={{ textAlign: "right" }}>Amount</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {a.purchases.map((o) => (
                  <tr key={o.id}>
                    <td className="mono" style={{ color: "var(--text-2)" }}>{o.id}</td>
                    <td style={{ color: "var(--text-2)" }}>{o.date}</td>
                    <td><span style={{ fontWeight: 600 }}>{o.item}</span> <span className="faint">· {o.plan}</span></td>
                    <td><span className="acc-chip">{o.method}</span></td>
                    <td className="mono" style={{ textAlign: "right" }}>${o.amount.toFixed(2)}</td>
                    <td className={o.status === "Completed" ? "o-done" : "o-refund"} style={{ fontWeight: 500 }}>{o.status}</td>
                    <td style={{ textAlign: "right" }}><a className="acc-recpt" href="#" onClick={(e) => e.preventDefault()}>Receipt <Icon name="arrowUR" size={12} /></a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </Reveal>
        </div>
      )}

      {/* SUPPORT */}
      {tab === "support" && (
        <div className="fade-in">
          <div className="acc-head">
            <h2 className="acc-h2">Your tickets</h2>
            <button className="btn btn-accent btn-sm" onClick={() => setComposing((c) => !c)}><Icon name="plus" size={15} /> New ticket</button>
          </div>

          {composing && (
            <div className="acc-compose">
              <input placeholder="Subject - e.g. Key not working" />
              <textarea placeholder="Describe your issue. Include your order ID if relevant…" />
              <div className="row gap" style={{ marginTop: 12, justifyContent: "flex-end" }}>
                <button className="btn btn-outline btn-sm" onClick={() => setComposing(false)}>Cancel</button>
                <button className="btn btn-accent btn-sm" onClick={() => { setComposing(false); }}><Icon name="check" size={14} /> Submit ticket</button>
              </div>
            </div>
          )}

          <div className="acc-tickets">
            {a.tickets.map((t, i) => {
              const c = t.status === "open" ? "warn" : "ok";
              return (
                <Reveal key={t.id} y={18} delay={i * 80}>
                <div className="acc-ticket">
                  <div className="acc-ticket-ic" style={{ background: t.status === "open" ? "var(--warn-bg)" : "var(--ok-bg)", color: t.status === "open" ? "var(--warn)" : "var(--ok)" }}>
                    <Icon name={t.status === "open" ? "clock" : "check"} size={18} />
                  </div>
                  <div className="acc-ticket-mid">
                    <div className="acc-ticket-subj">{t.subject}</div>
                    <div className="acc-ticket-prev">{t.preview}</div>
                  </div>
                  <div className="acc-ticket-meta">
                    <StatusBadge status={c} label={t.status === "open" ? "Awaiting reply" : "Resolved"} />
                    <div className="acc-ticket-time">#{t.id} · {t.updated}</div>
                  </div>
                </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      )}

      {/* SETTINGS */}
      {tab === "settings" && (
        <Reveal className="acc-settings">
          <div className="acc-set-card full">
            <div className="acc-set-head"><span className="acc-set-ic"><Icon name="headset" size={17} /></span><span className="acc-set-title">Connected account</span></div>
            <div className="acc-discord-card">
              <div className="acc-discord-av">
<Icon name="discord" size={22} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{a.user.handle}</div>
                <div className="status ok" style={{ marginTop: 3 }}><span className="dot" />Linked - keys deliver to your DMs</div>
              </div>
              <button className="btn btn-outline btn-sm">Disconnect</button>
            </div>
          </div>

          <div className="acc-set-card">
            <div className="acc-set-head"><span className="acc-set-ic"><Icon name="user" size={17} /></span><span className="acc-set-title">Profile</span></div>
            <div className="acc-field"><span className="acc-field-l">Display name</span><span className="acc-field-v">{a.user.name}</span></div>
            <div className="acc-field"><span className="acc-field-l">Email</span><span className="acc-field-v mono" style={{ fontSize: 12.5 }}>s•••••@gmail.com</span></div>
            <div className="acc-field"><span className="acc-field-l">Member tier</span><span className="badge badge-accent" style={{ padding: "3px 8px" }}>{a.user.tier}</span></div>
            <div className="acc-field"><span className="acc-field-l">Language</span><span className="acc-field-v">English</span></div>
          </div>

          <div className="acc-set-card">
            <div className="acc-set-head"><span className="acc-set-ic"><Icon name="shield" size={17} /></span><span className="acc-set-title">Notifications</span></div>
            <Pref label="Key expiry reminders" desc="DM me before a key runs out" def={true} />
            <Pref label="Product updates" desc="New releases & status changes" def={true} />
            <Pref label="Promotions" desc="Sales and discount codes" def={false} />
          </div>

          <div className="acc-set-card full">
            <div className="acc-set-head"><span className="acc-set-ic"><Icon name="gauge" size={17} /></span><span className="acc-set-title">Security</span></div>
            <div className="acc-field"><div><div className="acc-field-v">Two-factor authentication</div><div className="acc-field-l" style={{ marginTop: 2 }}>Via Discord</div></div><span className="status ok"><span className="dot" />Enabled</span></div>
            <div className="acc-field"><div><div className="acc-field-v">Active sessions</div><div className="acc-field-l" style={{ marginTop: 2 }}>2 devices signed in</div></div><button className="btn btn-outline btn-sm">Manage</button></div>
            <div className="row gap" style={{ marginTop: 16, flexWrap: "wrap" }}>
              <button className="btn btn-ghost btn-sm" onClick={() => go("home")}><Icon name="logout" size={14} /> Sign out</button>
              <button className="btn btn-outline btn-sm" style={{ color: "var(--down)", borderColor: "var(--down)" }}>Delete account</button>
            </div>
          </div>
        </Reveal>
      )}
    </section>
  );
}

function Pref({ label, desc, def }) {
  const [on, setOn] = React.useState(def);
  return (
    <div className="acc-field">
      <div><div className="acc-field-v">{label}</div><div className="acc-field-l" style={{ marginTop: 2 }}>{desc}</div></div>
      <div className={`acc-toggle ${on ? "on" : ""}`} onClick={() => setOn(!on)} />
    </div>
  );
}

Object.assign(window, { Account });
