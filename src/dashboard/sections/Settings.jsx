import React from 'react';

function DashSettings() {
  const [settings, setSettings] = React.useState(() => {
    const def = defaultSettings();
    const s = window.CK?.SETTINGS || {};
    const merged = { ...def };
    for (const k of Object.keys(def)) merged[k] = { ...def[k], ...(s[k] || {}) };
    return merged;
  });
  const [admins, setAdmins] = React.useState(() => window.CK?.ADMINS || []);
  const [newId, setNewId] = React.useState("");
  const [newName, setNewName] = React.useState("");
  const [newRole, setNewRole] = React.useState("Support");
  const [saveState, setSaveState] = React.useState("idle"); // idle | saving | saved | error

  // Sync window.CK.SETTINGS on every change
  React.useEffect(() => { window.CK.SETTINGS = settings; }, [settings]);

  // Auto-save settings with 1.5s debounce
  const isFirstRender = React.useRef(true);
  React.useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    setSaveState("saving");
    const timer = setTimeout(async () => {
      const res = await window.CKData.saveSiteSettings(settings);
      setSaveState(res?.error ? "error" : "saved");
      if (!res?.error) setTimeout(() => setSaveState("idle"), 2000);
    }, 1500);
    return () => clearTimeout(timer);
  }, [settings]);

  const set = (group, key, val) => setSettings((s) => ({ ...s, [group]: { ...s[group], [key]: val } }));
  const togglePayment = (m) => setSettings((s) => ({ ...s, payments: { ...s.payments, [m]: !s.payments[m] } }));

  const persistAdmins = React.useCallback(async (list) => {
    setSaveState("saving");
    const res = await window.CKData.saveAdmins(list);
    setSaveState(res?.error ? "error" : "saved");
    if (!res?.error) setTimeout(() => setSaveState("idle"), 2000);
  }, []);

  const addAdmin = () => {
    if (!/^\d{15,20}$/.test(newId.trim())) { alert("Enter a valid Discord ID (15–20 digits)."); return; }
    const next = [...admins, { id: newId.trim(), discord_id: newId.trim(), name: newName.trim() || "unnamed", role: newRole, you: false }];
    setAdmins(next);
    setNewId(""); setNewName("");
    persistAdmins(next);
  };

  const removeAdmin = (id) => {
    const next = admins.filter((x) => x.id !== id);
    setAdmins(next);
    persistAdmins(next);
  };

  const g = settings.general, store = settings.store, dis = settings.discord;
  const payList = Object.keys(settings.payments);
  const roleColor = { Owner: "var(--accent-hi)", Admin: "var(--ok)", Support: "var(--warn)" };

  const saveIndicator = {
    saving: <span className="status" style={{ color: "var(--text-3)", alignSelf: "center", fontSize: 12 }}>Saving…</span>,
    saved:  <span className="status ok" style={{ alignSelf: "center" }}><span className="dot" />Saved</span>,
    error:  <span className="status" style={{ color: "var(--down)", alignSelf: "center" }}>Save failed</span>,
    idle:   null,
  }[saveState];

  return (
    <div className="setg">
      <style>{`
        .setg { max-width: 920px; }
        .setg-topbar { display: flex; align-items: center; justify-content: flex-end; min-height: 28px; margin-bottom: 18px; }
        .setg-sec { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); padding: 24px; margin-bottom: 18px; }
        .setg-sec-head { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
        .setg-sec-ic { width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center; background: var(--surface-2); border: 1px solid var(--border-soft); color: var(--accent-hi); flex-shrink: 0; }
        .setg-sec-title { font-size: 15px; font-weight: 600; }
        .setg-sec-sub { font-size: 12.5px; color: var(--text-3); margin-top: 1px; }
        .setg-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .setg-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 15px 0; border-bottom: 1px solid var(--border-soft); }
        .setg-row:last-child { border-bottom: none; }
        .setg-row-name { font-size: 13.5px; font-weight: 500; }
        .setg-row-desc { font-size: 12px; color: var(--text-3); margin-top: 2px; max-width: 380px; }

        .setg-pays { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 10px; }
        .setg-pay { display: flex; align-items: center; gap: 10px; padding: 12px 13px; border-radius: var(--r-sm); border: 1px solid var(--border); background: var(--surface-2); cursor: pointer; transition: all 0.15s var(--ease); }
        .setg-pay:hover { border-color: var(--border-strong); }
        .setg-pay.on { background: var(--accent-soft); border-color: var(--accent-line); }
        .setg-pay-box { width: 18px; height: 18px; border-radius: 5px; border: 1px solid var(--border-strong); display: grid; place-items: center; flex-shrink: 0; }
        .setg-pay.on .setg-pay-box { background: var(--accent); border-color: var(--accent); color: #fff; }
        .setg-pay-name { font-size: 12.5px; font-weight: 500; }

        .setg-admins { display: flex; flex-direction: column; gap: 8px; }
        .setg-admin { display: flex; align-items: center; gap: 13px; padding: 12px 14px; border-radius: var(--r-sm); background: var(--surface-2); border: 1px solid var(--border-soft); }
        .setg-admin-av { width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center; font-weight: 700; color: #fff; background: linear-gradient(150deg, var(--accent-hi), var(--accent-dim)); flex-shrink: 0; }
        .setg-admin-name { font-size: 13.5px; font-weight: 600; }
        .setg-admin-id { font-family: var(--mono); font-size: 11px; color: var(--text-4); margin-top: 2px; }
        .setg-role { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.06em; padding: 4px 9px; border-radius: var(--r-xs); border: 1px solid var(--border); text-transform: uppercase; }
        .setg-addrow { display: grid; grid-template-columns: 1.4fr 1fr auto auto; gap: 10px; margin-top: 14px; padding-top: 16px; border-top: 1px solid var(--border-soft); }
        @media (max-width: 700px) { .setg-grid2 { grid-template-columns: 1fr; } .setg-addrow { grid-template-columns: 1fr; } }
      `}</style>

      {/* Auto-save indicator */}
      <div className="setg-topbar">{saveIndicator}</div>

      {/* GENERAL */}
      <div className="setg-sec">
        <div className="setg-sec-head">
          <span className="setg-sec-ic"><Icon name="gauge" size={18} /></span>
          <div><div className="setg-sec-title">General</div><div className="setg-sec-sub">Core store identity and contact.</div></div>
        </div>
        <div className="setg-grid2">
          <div className="dsh-field"><label className="dsh-label">Store name</label><input className="dsh-input" value={g.storeName} onChange={(e) => set("general", "storeName", e.target.value)} /></div>
          <div className="dsh-field"><label className="dsh-label">Tagline</label><input className="dsh-input" value={g.tagline} onChange={(e) => set("general", "tagline", e.target.value)} /></div>
          <div className="dsh-field"><label className="dsh-label">Support email</label><input className="dsh-input mono" value={g.supportEmail} onChange={(e) => set("general", "supportEmail", e.target.value)} /></div>
          <div className="dsh-field"><label className="dsh-label">Currency</label>
            <select className="dsh-select" value={g.currency} onChange={(e) => set("general", "currency", e.target.value)}>
              {["USD ($)", "EUR (€)", "GBP (£)", "Robux (R$)"].map((x) => <option key={x}>{x}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* STORE OPTIONS */}
      <div className="setg-sec">
        <div className="setg-sec-head">
          <span className="setg-sec-ic"><Icon name="cart" size={18} /></span>
          <div><div className="setg-sec-title">Storefront</div><div className="setg-sec-sub">This site is a showcase - buy buttons redirect to your seller page.</div></div>
        </div>
        <div className="dsh-field">
          <label className="dsh-label">Redirect URL (where "Buy" sends visitors)</label>
          <input className="dsh-input mono" value={store.redirectUrl} onChange={(e) => set("store", "redirectUrl", e.target.value)} placeholder="https://…" />
        </div>
        {[
          { key: "maintenance", name: "Maintenance mode", desc: "Take the public site offline and show the maintenance page. The dashboard stays reachable." },
          { key: "showStock", name: "Show stock counts", desc: "Display remaining-stock numbers on product cards (visual only)." },
          { key: "showStatus", name: "Show live status badges", desc: "Display the Undetected / Updating / Down badge on each product." },
        ].map((o) => (
          <div key={o.key} className="setg-row">
            <div><div className="setg-row-name">{o.name}</div><div className="setg-row-desc">{o.desc}</div></div>
            <div className={`dsh-toggle ${store[o.key] ? "on" : ""}`} onClick={() => set("store", o.key, !store[o.key])} />
          </div>
        ))}
      </div>

      {/* PAYMENTS */}
      <div className="setg-sec">
        <div className="setg-sec-head">
          <span className="setg-sec-ic"><Icon name="wallet" size={18} /></span>
          <div><div className="setg-sec-title">Payment badges</div><div className="setg-sec-sub">Display only - shown as accepted methods in the footer. No checkout happens on this site.</div></div>
        </div>
        <div className="setg-pays">
          {payList.map((m) => (
            <div key={m} className={`setg-pay ${settings.payments[m] ? "on" : ""}`} onClick={() => togglePayment(m)}>
              <span className="setg-pay-box">{settings.payments[m] && <Icon name="check" size={13} />}</span>
              <span className="setg-pay-name">{m}</span>
            </div>
          ))}
        </div>
      </div>

      {/* DISCORD */}
      <div className="setg-sec">
        <div className="setg-sec-head">
          <span className="setg-sec-ic"><Icon name="headset" size={18} /></span>
          <div><div className="setg-sec-title">Discord integration</div><div className="setg-sec-sub">OAuth login and community link.</div></div>
        </div>
        <div className="setg-grid2">
          <div className="dsh-field"><label className="dsh-label">Server invite URL</label><input className="dsh-input mono" value={dis.invite} onChange={(e) => set("discord", "invite", e.target.value)} /></div>
          <div className="dsh-field"><label className="dsh-label">OAuth client ID</label><input className="dsh-input mono" value={dis.clientId} onChange={(e) => set("discord", "clientId", e.target.value)} /></div>
        </div>
        <div className="setg-row" style={{ marginTop: 4 }}>
          <div><div className="setg-row-name">Require Discord login for dashboard</div><div className="setg-row-desc">Only whitelisted Discord IDs below can open this panel.</div></div>
          <div className={`dsh-toggle ${dis.gateDashboard ? "on" : ""}`} onClick={() => set("discord", "gateDashboard", !dis.gateDashboard)} />
        </div>
      </div>

      {/* ADMIN WHITELIST */}
      <div className="setg-sec">
        <div className="setg-sec-head">
          <span className="setg-sec-ic"><Icon name="shield" size={18} /></span>
          <div><div className="setg-sec-title">Admin whitelist</div><div className="setg-sec-sub">Discord IDs allowed to access this dashboard. Changes save immediately.</div></div>
        </div>
        <div className="setg-admins">
          {admins.map((a) => (
            <div key={a.id} className="setg-admin">
              <div className="setg-admin-av" style={a.role !== "Owner" ? { background: "linear-gradient(150deg, var(--surface-3), var(--surface-2))", color: "var(--text-2)" } : null}>{(a.name || "?")[0].toUpperCase()}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="row gap-sm">
                  <span className="setg-admin-name">{a.name}</span>
                  {a.you && <span className="badge badge-accent" style={{ padding: "2px 7px" }}>YOU</span>}
                </div>
                <div className="setg-admin-id">{a.id}</div>
              </div>
              <span className="setg-role" style={{ color: roleColor[a.role], borderColor: roleColor[a.role] }}>{a.role}</span>
              {!a.you && <button className="prd-mini" title="Remove" onClick={() => removeAdmin(a.id)} style={{ color: "var(--down)" }}><Icon name="minus" size={15} /></button>}
            </div>
          ))}
        </div>
        <div className="setg-addrow">
          <input className="dsh-input mono" placeholder="Discord ID (e.g. 1849201048576…)" value={newId} onChange={(e) => setNewId(e.target.value.replace(/[^\d]/g, ""))} />
          <input className="dsh-input" placeholder="Label / name" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <select className="dsh-select" style={{ width: 130 }} value={newRole} onChange={(e) => setNewRole(e.target.value)}>
            {["Admin", "Support"].map((r) => <option key={r}>{r}</option>)}
          </select>
          <button className="dsh-btn dsh-btn-accent" onClick={addAdmin}><Icon name="plus" size={15} /> Add</button>
        </div>
      </div>

      {/* DANGER */}
      <div className="setg-sec" style={{ borderColor: "var(--down)" }}>
        <div className="setg-sec-head">
          <span className="setg-sec-ic" style={{ color: "var(--down)" }}><Icon name="bolt" size={18} /></span>
          <div><div className="setg-sec-title">Danger zone</div><div className="setg-sec-sub">Irreversible actions.</div></div>
        </div>
        <div className="row gap" style={{ flexWrap: "wrap" }}>
          <button className="dsh-btn dsh-btn-danger" onClick={() => { if (confirm("Reset settings in this editor?")) setSettings(defaultSettings()); }}><Icon name="refresh" size={15} /> Reset customizations</button>
          <button className="dsh-btn dsh-btn-danger" onClick={() => alert("This would purge all key data (backend).")}><Icon name="minus" size={15} /> Purge key database</button>
        </div>
      </div>
    </div>
  );
}

function defaultSettings() {
  return {
    general: { storeName: "CheapKeyz", tagline: "Premium Roblox Keys", supportEmail: "support@cheapkeyz.gg", currency: "USD ($)" },
    store: { redirectUrl: "https://cheapkeyz.sellix.io", maintenance: false, showStock: false, showStatus: true },
    payments: { Card: true, PayPal: true, Crypto: true, "Apple Pay": true, "Google Pay": false, CashApp: true, Robux: true },
    discord: { invite: "https://discord.gg/cheapkeyz", clientId: "1184920104857600000", gateDashboard: true },
  };
}

Object.assign(window, { DashSettings });
