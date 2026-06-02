import React from 'react';

/* CheapKeyz - Account (public customer dashboard)
   Signed-in customer hub for licenses, purchase history, tickets, and profile
   settings. Private data comes from the auth-scoped CheapKeyz store.
*/

function Account({ go, isLoggedIn, accountLoading = false, loginWithDiscord, logout }) {
  const [tab, setTab] = React.useState("purchases");
  const [revealed, setRevealed] = React.useState({});
  const [copied, setCopied] = React.useState(null);
  const [composing, setComposing] = React.useState(false);
  const [, refreshSupport] = React.useState(0);
  const [activeTicketId, setActiveTicketId] = React.useState(null);
  const [ticketForm, setTicketForm] = React.useState({ subject: "", productId: "", message: "" });
  const [replyText, setReplyText] = React.useState("");
  const [ticketBusy, setTicketBusy] = React.useState("");
  const [ticketError, setTicketError] = React.useState("");

  const account = window.CK?.ACCOUNT || {};
  const a = {
    user: { name: "Account", handle: "Discord linked", tier: "MEMBER", since: "", days: 0, hue: 285, ...(account.user || {}) },
    stats: { activeKeys: 0, purchases: 0, tickets: 0, ...(account.stats || {}) },
    keys: Array.isArray(account.keys) ? account.keys : [],
    purchases: Array.isArray(account.purchases) ? account.purchases : [],
    tickets: Array.isArray(account.tickets) ? account.tickets : [],
  };
  const userName = a.user.name || "Account";
  const userInitial = (userName.trim()[0] || "A").toUpperCase();
  const activeTicket = a.tickets.find((t) => t.id === activeTicketId) || a.tickets[0] || null;
  const supportProducts = (window.CK?.PRODUCTS || []).filter((p) => p.visible !== false);

  React.useEffect(() => {
    if (!isLoggedIn || !window.CKData?.loadCheapKeyzStore) return;
    let live = true;
    const tick = async () => {
      await window.CKData.loadCheapKeyzStore();
      if (live) syncSupport();
    };
    const id = window.setInterval(tick, 3000);
    return () => { live = false; window.clearInterval(id); };
  }, [isLoggedIn]);

  if (accountLoading) return <AccountGate go={go} mode="checking" />;
  if (!isLoggedIn) return <AccountGate go={go} mode="login" loginWithDiscord={loginWithDiscord} />;

  const copyKey = (key, i) => {
    if (!key) return;
    navigator.clipboard?.writeText(key).then(() => {
      setCopied(i);
      setTimeout(() => setCopied(null), 1400);
    });
  };
  const grad = (h) => `linear-gradient(150deg, oklch(0.64 0.19 ${h}), oklch(0.46 0.16 ${h}))`;
  const syncSupport = () => refreshSupport((v) => v + 1);

  const createSupportTicket = async () => {
    setTicketError("");
    setTicketBusy("create");
    const res = await window.CKData.createTicket(ticketForm);
    setTicketBusy("");
    if (res.error) {
      setTicketError(res.error.message || "Could not create ticket");
      return;
    }
    setTicketForm({ subject: "", productId: "", message: "" });
    setComposing(false);
    setActiveTicketId(res.ticketId || null);
    syncSupport();
  };

  const replySupportTicket = async () => {
    if (!activeTicket || activeTicket.status === "closed" || !replyText.trim()) return;
    setTicketError("");
    setTicketBusy("reply");
    const res = await window.CKData.replyToTicket(activeTicket.id, replyText, "user");
    setTicketBusy("");
    if (res.error) {
      setTicketError(res.error.message || "Could not send reply");
      return;
    }
    setReplyText("");
    setActiveTicketId(activeTicket.id);
    syncSupport();
  };

  const tabs = [
    { id: "purchases", label: "Purchases", icon: "history", count: a.purchases.length },
    { id: "support", label: "Support", icon: "headset", count: a.tickets.filter((t) => t.status === "open").length || null },
    { id: "settings", label: "Settings", icon: "user" },
  ];

  return (
    <section className="acc">
      <AccountStyles />

      <div className="acc-hero fade-in">
        <div className="acc-hero-bg" />
        <div className="acc-hero-in">
          <div className="acc-av" style={{ background: grad(a.user.hue) }}>
            {a.user.avatar ? <img src={a.user.avatar} alt={userName} referrerPolicy="no-referrer" /> : userInitial}
          </div>
          <div className="acc-id">
            <div className="row gap-sm" style={{ flexWrap: "wrap" }}>
              <span className="acc-name">{userName}</span>
              <span className="badge badge-accent">{a.user.tier || "MEMBER"}</span>
            </div>
            <div className="acc-handle">
              <span className="acc-discord-dot"><Icon name="discord" size={13} />{a.user.handle || "Discord linked"}</span>
              {a.user.since && <span style={{ color: "var(--text-4)" }}>-</span>}
              {a.user.since && <span>Member since {a.user.since}</span>}
            </div>
          </div>
          <div className="acc-stats">
            <div className="acc-stat"><div className="acc-stat-v">{a.stats.purchases}</div><div className="acc-stat-l">Purchases</div></div>
            <div className="acc-stat"><div className="acc-stat-v">{a.user.days || 0}</div><div className="acc-stat-l">Days member</div></div>
          </div>
        </div>
      </div>

      <div className="acc-tabs">
        {tabs.map((t) => (
          <button key={t.id} className={`acc-tab ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} size={16} /> {t.label}
            {t.count != null && <span className="acc-tab-ct">{t.count}</span>}
          </button>
        ))}
      </div>

      {tab === "purchases" && (
        <div className="fade-in">
          <div className="acc-head">
            <h2 className="acc-h2">Purchase history</h2>
            <span className="faint" style={{ fontSize: 12.5 }}>Receipts are emailed and available on the payment provider.</span>
          </div>
          {a.purchases.length === 0 ? (
            <AccountEmpty icon="history" title="No purchases yet" text="Orders will appear here as soon as checkout finishes." action={() => go("shop")} actionLabel="Browse shop" />
          ) : (
            <Reveal>
              <div className="acc-table-wrap">
                <table className="acc-table">
                  <thead><tr><th>Order</th><th>Date</th><th>Product</th><th>Method</th><th style={{ textAlign: "right" }}>Amount</th><th>Status</th><th></th></tr></thead>
                  <tbody>
                    {a.purchases.map((o) => (
                      <tr key={o.id}>
                        <td className="mono" style={{ color: "var(--text-2)" }}>{o.id}</td>
                        <td style={{ color: "var(--text-2)" }}>{o.date}</td>
                        <td><span style={{ fontWeight: 600 }}>{o.item || "Order"}</span> <span className="faint">{o.plan ? `- ${o.plan}` : ""}</span></td>
                        <td><span className="acc-chip">{o.method || "Payment"}</span></td>
                        <td className="mono" style={{ textAlign: "right" }}>${Number(o.amount || 0).toFixed(2)}</td>
                        <td className={o.status === "Completed" || o.status === "completed" ? "o-done" : "o-refund"} style={{ fontWeight: 500 }}>{o.status || "Processing"}</td>
                        <td style={{ textAlign: "right" }}><a className="acc-recpt" href="#" onClick={(e) => e.preventDefault()}>Receipt <Icon name="arrowUR" size={12} /></a></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Reveal>
          )}
        </div>
      )}

      {tab === "support" && (
        <div className="fade-in">
          <div className="acc-head">
            <h2 className="acc-h2">Your tickets</h2>
            <button className="btn btn-accent btn-sm" onClick={() => setComposing((c) => !c)}><Icon name="plus" size={15} /> New ticket</button>
          </div>

          {composing && (
            <div className="acc-compose">
              <input
                placeholder="Subject - e.g. Key not working"
                value={ticketForm.subject}
                onChange={(e) => setTicketForm((f) => ({ ...f, subject: e.target.value }))}
              />
              <select
                className="acc-compose-select"
                value={ticketForm.productId}
                onChange={(e) => setTicketForm((f) => ({ ...f, productId: e.target.value }))}
              >
                <option value="">General support</option>
                {supportProducts.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <textarea
                placeholder="Describe your issue. Include your order ID if relevant."
                value={ticketForm.message}
                onChange={(e) => setTicketForm((f) => ({ ...f, message: e.target.value }))}
              />
              <div className="row gap" style={{ marginTop: 12, justifyContent: "flex-end" }}>
                <button className="btn btn-outline btn-sm" onClick={() => setComposing(false)}>Cancel</button>
                <button className="btn btn-accent btn-sm" onClick={createSupportTicket} disabled={ticketBusy === "create"}>
                  <Icon name="check" size={14} /> {ticketBusy === "create" ? "Submitting" : "Submit ticket"}
                </button>
              </div>
            </div>
          )}

          {ticketError && <div className="acc-ticket-error">{ticketError}</div>}

          {a.tickets.length === 0 ? (
            <AccountEmpty icon="headset" title="No tickets" text="Support conversations linked to this Discord account will appear here." />
          ) : (
            <div className="acc-ticket-workspace">
              <div className="acc-tickets">
                {a.tickets.map((t, i) => {
                  const stateLabel = t.status === "open" ? "Awaiting support" : t.status === "pending" ? "Support replied" : "Resolved";
                  const c = t.status === "open" ? "warn" : "ok";
                  return (
                    <Reveal key={t.id || i} y={18} delay={i * 50}>
                      <button className={`acc-ticket ${activeTicket?.id === t.id ? "active" : ""}`} onClick={() => setActiveTicketId(t.id)}>
                        <div className="acc-ticket-ic" style={{ background: t.status === "open" ? "var(--warn-bg)" : "var(--ok-bg)", color: t.status === "open" ? "var(--warn)" : "var(--ok)" }}>
                          <Icon name={t.status === "open" ? "clock" : "check"} size={18} />
                        </div>
                        <div className="acc-ticket-mid">
                          <div className="acc-ticket-subj">{t.subject || "Support ticket"}</div>
                          <div className="acc-ticket-prev">{t.preview || "No messages yet"}</div>
                        </div>
                        <div className="acc-ticket-meta">
                          <StatusBadge status={c} label={stateLabel} />
                          <div className="acc-ticket-time">#{t.id || "new"} - {t.updated || "just now"}</div>
                        </div>
                      </button>
                    </Reveal>
                  );
                })}
              </div>

              {activeTicket && (
                <div className="acc-ticket-thread">
                  <div className="acc-thread-head">
                    <div>
                      <div className="acc-thread-title">{activeTicket.subject}</div>
                      <div className="acc-thread-meta">#{activeTicket.id} - {activeTicket.product || "General support"} - {activeTicket.updated || "just now"}</div>
                    </div>
                    <span className={`acc-priority ${activeTicket.priority || "low"}`}>{activeTicket.priority || "low"}</span>
                  </div>
                  <div className="acc-thread-body">
                    {(activeTicket.thread || []).map((m, i) => (
                      <div key={i} className={`acc-thread-msg ${m.from}`}>
                        <div className="acc-thread-bubble">{m.body}</div>
                        <div className="acc-thread-time">{m.from === "admin" ? "Support" : "You"} - {m.t}</div>
                      </div>
                    ))}
                  </div>
                  <div className="acc-thread-compose">
                    <textarea
                      placeholder={activeTicket.status === "closed" ? "Closed tickets cannot receive replies." : "Add a reply..."}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      disabled={activeTicket.status === "closed"}
                      onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) replySupportTicket(); }}
                    />
                    <button className="btn btn-accent btn-sm" onClick={replySupportTicket} disabled={activeTicket.status === "closed" || ticketBusy === "reply" || !replyText.trim()}>
                      <Icon name="arrow" size={14} /> {ticketBusy === "reply" ? "Sending" : "Reply"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === "settings" && (
        <Reveal className="acc-settings">
          <div className="acc-set-card full">
            <div className="acc-set-head"><span className="acc-set-ic"><Icon name="headset" size={17} /></span><span className="acc-set-title">Connected account</span></div>
            <div className="acc-discord-card">
              <div className="acc-discord-av">{a.user.avatar ? <img src={a.user.avatar} alt={userName} referrerPolicy="no-referrer" /> : <Icon name="discord" size={22} />}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis" }}>{a.user.handle || userName}</div>
                <div className="status ok" style={{ marginTop: 3 }}><span className="dot" />Linked - keys deliver to your DMs</div>
              </div>
            </div>
          </div>

          <div className="acc-set-card">
            <div className="acc-set-head"><span className="acc-set-ic"><Icon name="user" size={17} /></span><span className="acc-set-title">Profile</span></div>
            <div className="acc-field"><span className="acc-field-l">Display name</span><span className="acc-field-v">{userName}</span></div>
            <div className="acc-field"><span className="acc-field-l">Discord</span><span className="acc-field-v mono" style={{ fontSize: 12.5 }}>{a.user.handle || "Connected"}</span></div>
          </div>

          <div className="acc-set-card full">
            <div className="acc-set-head"><span className="acc-set-ic"><Icon name="gauge" size={17} /></span><span className="acc-set-title">Security</span></div>
            <div className="acc-field"><div><div className="acc-field-v row gap-sm"><Icon name="discord" size={15} style={{ color: "#a8b1ff" }} />Discord sign-in</div><div className="acc-field-l" style={{ marginTop: 2 }}>Current account session</div></div><span className="status ok"><span className="dot" />Active</span></div>
            <div className="row gap" style={{ marginTop: 16, flexWrap: "wrap" }}>
              <button className="btn btn-ghost btn-sm" onClick={logout}><Icon name="logout" size={14} /> Sign out</button>
            </div>
          </div>
        </Reveal>
      )}
    </section>
  );
}

function AccountGate({ go, mode, loginWithDiscord }) {
  const checking = mode === "checking";
  return (
    <section className="acc-gate-wrap">
      <style>{`
        .acc-gate-wrap { min-height: calc(100vh - 68px); display: grid; place-items: center; padding: 54px 20px; }
        .acc-gate { position: relative; overflow: hidden; background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-xl); padding: 42px 34px; text-align: center; max-width: 430px; width: 100%; box-shadow: var(--sh-lg); }
        .acc-gate::before { content: ""; position: absolute; inset: 0; background:
          pointer-events: none; opacity: 0.55; }
        .acc-gate > * { position: relative; }
        .acc-login-title { font-size: 26px; font-weight: 700; margin: 20px 0 10px; letter-spacing: -0.03em; }
        .acc-login-sub { color: var(--text-2); margin-bottom: 28px; font-size: 14px; line-height: 1.65; }
        .acc-discord-btn { display: inline-flex; align-items: center; justify-content: center; gap: 10px; height: 46px; padding: 0 22px; background: #5865f2; color: white; border: none; border-radius: var(--r-sm); font-weight: 600; cursor: pointer; transition: all 0.2s var(--ease); font-size: 14.5px; width: 100%; margin-bottom: 12px; box-shadow: 0 4px 14px -4px rgba(88,101,242,0.5); }
        .acc-discord-btn:hover { background: #4752c4; transform: translateY(-1px); }
        .acc-back-btn { height: 42px; padding: 0 18px; background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--r-sm); color: var(--text-3); cursor: pointer; font-weight: 500; transition: all 0.2s var(--ease); width: 100%; font-size: 14px; }
        .acc-back-btn:hover { background: var(--surface-3); border-color: var(--border-strong); color: var(--text); }
        .acc-spinner { width: 30px; height: 30px; border-radius: 50%; border: 2px solid var(--border); border-top-color: var(--accent-hi); animation: accSpin 0.8s linear infinite; margin: 0 auto; }
        @keyframes accSpin { to { transform: rotate(360deg); } }
      `}</style>
      <div className="acc-gate fade-in">
        <div style={{ display: "grid", placeItems: "center" }}>{checking ? <div className="acc-spinner" /> : <LogoMark size={36} />}</div>
        <div className="acc-login-title">{checking ? "Opening your account" : "Sign in to view your account"}</div>
        <div className="acc-login-sub">{checking ? "Checking your Discord session and loading your account." : "Log in with Discord to access your keys, purchases, and support tickets."}</div>
        {!checking && (
          <button className="acc-discord-btn" onClick={loginWithDiscord}>
            <Icon name="discord" size={20} /> Continue with Discord
          </button>
        )}
        <button className="acc-back-btn" onClick={() => go("home")}>Back to store</button>
      </div>
    </section>
  );
}

function AccountEmpty({ icon, title, text, action, actionLabel }) {
  return (
    <div className="acc-empty">
      <span className="acc-empty-ic"><Icon name={icon} size={22} /></span>
      <div className="acc-empty-title">{title}</div>
      <p>{text}</p>
      {action && <button className="btn btn-ghost btn-sm" onClick={action}>{actionLabel}</button>}
    </div>
  );
}

function AccountStyles() {
  return (
    <style>{`
      .acc { width: 100%; max-width: 1080px; margin: 0 auto; padding: 36px 28px 90px; }
      .acc-hero { position: relative; border-radius: var(--r-xl); overflow: hidden; border: 1px solid var(--border); }
      .acc-hero-bg { position: absolute; inset: 0; background: radial-gradient(140% 120% at 0% 0%, var(--accent-soft) 0%, transparent 42%), radial-gradient(120% 130% at 100% 0%, oklch(0.62 0.16 230 / 0.14) 0%, transparent 45%), oklch(0.165 0.007 274); }
      .acc-hero-bg::after { content: ""; position: absolute; inset: 0; background-image: radial-gradient(oklch(1 0 0 / 0.04) 1px, transparent 1px); background-size: 22px 22px; }
      .acc-hero-in { position: relative; padding: 30px 32px; display: flex; align-items: center; gap: 24px; flex-wrap: wrap; }
      .acc-av { width: 88px; height: 88px; border-radius: 26px; display: grid; place-items: center; font-weight: 700; font-size: 34px; color: #fff; flex-shrink: 0; border: 1px solid var(--border-strong); box-shadow: 0 14px 40px -12px var(--accent-glow); overflow: hidden; }
      .acc-av img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .acc-id { min-width: 0; }
      .acc-name { font-size: 26px; font-weight: 700; letter-spacing: -0.035em; }
      .acc-handle { font-family: var(--mono); font-size: 12.5px; color: var(--text-3); margin-top: 5px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .acc-discord-dot { display: inline-flex; align-items: center; gap: 6px; color: #a8b1ff; min-width: 0; }
      .acc-stats { margin-left: auto; display: flex; gap: 10px; flex-wrap: wrap; }
      .acc-stat { padding: 14px 20px; border-radius: var(--r); background: oklch(0.135 0.006 274 / 0.6); border: 1px solid var(--border-soft); text-align: center; min-width: 92px; }
      .acc-stat-v { font-family: var(--mono); font-size: 23px; font-weight: 600; letter-spacing: -0.02em; }
      .acc-stat-l { font-size: 11px; color: var(--text-3); margin-top: 3px; }
      .acc-tabs { display: flex; gap: 4px; margin: 26px 0 24px; border-bottom: 1px solid var(--border-soft); overflow-x: auto; }
      .acc-tab { display: flex; align-items: center; gap: 9px; padding: 13px 16px; font-size: 14px; font-weight: 500; color: var(--text-3); border-bottom: 2px solid transparent; transition: all 0.16s var(--ease); white-space: nowrap; }
      .acc-tab:hover { color: var(--text-2); }
      .acc-tab.active { color: var(--text); border-bottom-color: var(--accent); }
      .acc-tab.active svg { color: var(--accent-hi); }
      .acc-tab-ct { font-family: var(--mono); font-size: 10.5px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; display: grid; place-items: center; background: var(--surface-2); color: var(--text-2); }
      .acc-tab.active .acc-tab-ct { background: var(--accent-soft); color: var(--accent-hi); }
      .acc-head { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-bottom: 16px; flex-wrap: wrap; }
      .acc-h2 { font-size: 17px; font-weight: 600; letter-spacing: -0.02em; }
      .acc-keys { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
      .acc-key { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); padding: 20px; transition: all 0.18s var(--ease); display: flex; flex-direction: column; gap: 15px; height: 100%; }
      .acc-key:hover { border-color: var(--border); }
      .acc-key.expired { opacity: 0.62; }
      .acc-key-top { display: flex; align-items: flex-start; gap: 13px; }
      .acc-key-ic { width: 46px; height: 46px; border-radius: 13px; display: grid; place-items: center; background: radial-gradient(120% 120% at 30% 10%, var(--accent-soft), var(--surface-2)); border: 1px solid var(--border); flex-shrink: 0; }
      .acc-key-name { font-weight: 600; font-size: 16.5px; letter-spacing: -0.02em; }
      .acc-key-tier { font-size: 12px; color: var(--text-3); margin-top: 1px; }
      .acc-chips { display: flex; gap: 6px; flex-wrap: wrap; }
      .acc-chip { font-family: var(--mono); font-size: 11px; color: var(--text-2); padding: 4px 9px; border-radius: var(--r-pill); background: var(--surface-2); border: 1px solid var(--border-soft); }
      .acc-prog-row { display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; margin-bottom: 7px; }
      .acc-prog-left { color: var(--text-3); font-family: var(--mono); }
      .acc-prog-track { height: 6px; border-radius: 3px; background: var(--surface-3); overflow: hidden; }
      .acc-prog-fill { height: 100%; border-radius: 3px; transition: width 0.4s var(--ease); }
      .acc-keystr { display: flex; align-items: center; gap: 8px; }
      .acc-keystr-box { flex: 1; min-width: 0; font-family: var(--mono); font-size: 13px; letter-spacing: 0.03em; padding: 10px 13px; border-radius: var(--r-sm); background: var(--bg); border: 1px solid var(--border-soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; user-select: all; }
      .acc-keystr-box .dots { color: var(--text-4); letter-spacing: 0.12em; }
      .acc-mini { width: 38px; height: 38px; flex-shrink: 0; display: grid; place-items: center; border-radius: var(--r-sm); border: 1px solid var(--border); background: var(--surface-2); color: var(--text-2); transition: all 0.15s var(--ease); }
      .acc-mini:hover { background: var(--surface-3); color: var(--text); border-color: var(--border-strong); }
      .acc-key-foot { display: flex; align-items: center; gap: 10px; padding-top: 4px; }
      .acc-key-hwid { font-family: var(--mono); font-size: 11px; color: var(--text-4); margin-left: auto; }
      .acc-table-wrap { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); overflow-x: auto; }
      .acc-table { width: 100%; min-width: 760px; border-collapse: collapse; }
      .acc-table th { text-align: left; font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--text-3); font-weight: 500; padding: 15px 18px; background: var(--surface-2); border-bottom: 1px solid var(--border-soft); }
      .acc-table td { padding: 16px 18px; border-bottom: 1px solid var(--border-soft); font-size: 13.5px; }
      .acc-table tr:last-child td { border-bottom: none; }
      .acc-table tbody tr:hover { background: var(--surface-2); }
      .acc-recpt { display: inline-flex; align-items: center; gap: 5px; color: var(--text-3); font-size: 12.5px; transition: color 0.15s; }
      .acc-recpt:hover { color: var(--accent-hi); }
      .o-done { color: var(--ok); } .o-refund { color: var(--text-3); }
      .acc-ticket-workspace { display: grid; grid-template-columns: minmax(300px, 0.82fr) minmax(0, 1.18fr); gap: 16px; align-items: start; }
      .acc-tickets { display: flex; flex-direction: column; gap: 12px; }
      .acc-ticket { width: 100%; text-align: left; display: flex; align-items: center; gap: 15px; background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); padding: 18px 20px; transition: all 0.16s var(--ease); cursor: pointer; color: var(--text); }
      .acc-ticket:hover, .acc-ticket.active { border-color: var(--border); background: var(--surface-2); transform: translateX(2px); }
      .acc-ticket.active { box-shadow: inset 3px 0 0 var(--accent); }
      .acc-ticket-ic { width: 42px; height: 42px; border-radius: 12px; display: grid; place-items: center; flex-shrink: 0; }
      .acc-ticket-mid { flex: 1; min-width: 0; }
      .acc-ticket-subj { font-weight: 600; font-size: 14.5px; }
      .acc-ticket-prev { font-size: 12.5px; color: var(--text-3); margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .acc-ticket-meta { text-align: right; flex-shrink: 0; }
      .acc-ticket-time { font-family: var(--mono); font-size: 11px; color: var(--text-4); margin-top: 6px; }
      .acc-compose { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); padding: 20px; margin-bottom: 14px; }
      .acc-compose textarea { width: 100%; min-height: 90px; resize: vertical; padding: 12px 14px; background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--r-sm); color: var(--text); font-family: inherit; font-size: 13.5px; line-height: 1.5; }
      .acc-compose textarea:focus, .acc-compose input:focus, .acc-compose-select:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
      .acc-compose input, .acc-compose-select { width: 100%; padding: 11px 14px; background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--r-sm); color: var(--text); font-family: inherit; font-size: 13.5px; margin-bottom: 12px; }
      .acc-ticket-error { margin-bottom: 14px; padding: 11px 13px; border-radius: var(--r-sm); color: var(--down); background: var(--down-bg); border: 1px solid color-mix(in srgb, var(--down) 45%, transparent); font-size: 13px; }
      .acc-ticket-thread { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); overflow: hidden; min-height: 440px; display: flex; flex-direction: column; }
      .acc-thread-head { display: flex; justify-content: space-between; gap: 14px; align-items: flex-start; padding: 18px 20px; border-bottom: 1px solid var(--border-soft); }
      .acc-thread-title { font-size: 15px; font-weight: 650; letter-spacing: -0.02em; }
      .acc-thread-meta { font-family: var(--mono); font-size: 11px; color: var(--text-4); margin-top: 4px; }
      .acc-priority { font-family: var(--mono); font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; border: 1px solid var(--border); border-radius: var(--r-xs); padding: 4px 8px; color: var(--text-3); }
      .acc-priority.med { color: var(--warn); border-color: var(--warn); }
      .acc-priority.high { color: var(--down); border-color: var(--down); }
      .acc-thread-body { flex: 1; overflow-y: auto; padding: 20px; display: flex; flex-direction: column; gap: 14px; }
      .acc-thread-msg { max-width: 82%; }
      .acc-thread-msg.user { margin-left: auto; }
      .acc-thread-bubble { padding: 12px 14px; border-radius: 14px; background: var(--surface-2); border: 1px solid var(--border-soft); font-size: 13.5px; line-height: 1.55; white-space: pre-wrap; }
      .acc-thread-msg.user .acc-thread-bubble { background: linear-gradient(180deg, var(--accent), var(--accent-dim)); color: var(--accent-ink); border-color: transparent; }
      .acc-thread-time { font-family: var(--mono); font-size: 10.5px; color: var(--text-4); margin-top: 5px; }
      .acc-thread-msg.user .acc-thread-time { text-align: right; }
      .acc-thread-compose { display: flex; gap: 10px; align-items: flex-end; padding: 16px; border-top: 1px solid var(--border-soft); }
      .acc-thread-compose textarea { flex: 1; resize: none; min-height: 42px; max-height: 120px; padding: 11px 13px; background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--r-sm); color: var(--text); font-family: inherit; font-size: 13.5px; line-height: 1.5; }
      .acc-thread-compose textarea:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
      .acc-settings { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
      .acc-set-card { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); padding: 22px; }
      .acc-set-card.full { grid-column: 1 / -1; }
      .acc-set-head { display: flex; align-items: center; gap: 11px; margin-bottom: 18px; }
      .acc-set-ic { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; background: var(--surface-2); border: 1px solid var(--border-soft); color: var(--accent-hi); }
      .acc-set-title { font-size: 14.5px; font-weight: 600; }
      .acc-field { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 13px 0; border-bottom: 1px solid var(--border-soft); }
      .acc-field:last-child { border-bottom: none; }
      .acc-field-l { font-size: 13px; color: var(--text-3); }
      .acc-field-v { font-size: 13.5px; font-weight: 500; text-align: right; }
      .acc-discord-card { display: flex; align-items: center; gap: 14px; padding: 16px; border-radius: var(--r); background: linear-gradient(120deg, oklch(0.42 0.13 274 / 0.22), var(--surface-2)); border: 1px solid oklch(0.55 0.16 274 / 0.3); }
      .acc-discord-av { width: 44px; height: 44px; border-radius: 12px; background: #5865f2; display: grid; place-items: center; color: #fff; flex-shrink: 0; overflow: hidden; }
      .acc-discord-av img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .acc-toggle { width: 46px; height: 26px; border-radius: 13px; background: var(--surface-3); border: 1px solid var(--border); position: relative; cursor: pointer; transition: all 0.18s var(--ease); flex-shrink: 0; }
      .acc-toggle.on { background: var(--accent-soft); border-color: var(--accent-line); }
      .acc-toggle::after { content: ""; position: absolute; width: 20px; height: 20px; border-radius: 50%; top: 2px; left: 2px; background: var(--text-3); transition: all 0.18s var(--ease); }
      .acc-toggle.on::after { left: 22px; background: var(--accent-hi); }
      .acc-empty { border: 1px dashed var(--border); background: var(--surface); border-radius: var(--r-lg); padding: 42px 22px; text-align: center; }
      .acc-empty-ic { width: 48px; height: 48px; display: grid; place-items: center; margin: 0 auto 14px; border-radius: 14px; background: var(--surface-2); color: var(--accent-hi); border: 1px solid var(--border-soft); }
      .acc-empty-title { font-weight: 650; font-size: 16px; margin-bottom: 6px; }
      .acc-empty p { color: var(--text-3); font-size: 13.5px; margin: 0 auto 16px; max-width: 340px; line-height: 1.55; }
      @media (max-width: 760px) {
        .acc { padding: 28px 18px 76px; }
        .acc-hero-in { padding: 24px; }
        .acc-stats { margin-left: 0; width: 100%; }
        .acc-keys, .acc-settings, .acc-ticket-workspace { grid-template-columns: 1fr; }
        .acc-ticket { align-items: flex-start; }
        .acc-ticket-meta { text-align: left; }
        .acc-thread-compose { flex-direction: column; align-items: stretch; }
      }
    `}</style>
  );
}

function Pref({ label, desc, def }) {
  const [on, setOn] = React.useState(def);
  return (
    <div className="acc-field">
      <div><div className="acc-field-v" style={{ textAlign: "left" }}>{label}</div><div className="acc-field-l" style={{ marginTop: 2 }}>{desc}</div></div>
      <div className={`acc-toggle ${on ? "on" : ""}`} onClick={() => setOn(!on)} />
    </div>
  );
}

Object.assign(window, { Account });
