import React from 'react';

/* CheapKeyz - Admin · Support tickets
   Two-pane inbox: ticket list + conversation thread with reply box.
   Live ticket data, fully interactive (status changes, replies append locally).
*/

function DashTickets() {
  const initial = window.CK?.TICKETS || [];

  const [tickets, setTickets] = React.useState(initial);
  const [activeId, setActiveId] = React.useState(initial[0]?.id || null);
  const [reply, setReply] = React.useState("");
  const [tab, setTab] = React.useState("open");
  const [busy, setBusy] = React.useState("");
  const [error, setError] = React.useState("");
  const adminProfile = React.useMemo(() => {
    const acct = window.CK?.ACCOUNT?.user || {};
    const roster = (window.CK?.ADMINS || []).find((a) => a.you) || {};
    const name = acct.name || roster.name || "Support";
    return { name, avatar: acct.avatar || roster.avatar || null, initial: (name[0] || "S").toUpperCase() };
  }, []);

  const syncTickets = React.useCallback(() => {
    const next = window.CK?.TICKETS || [];
    setTickets(next);
    setActiveId((id) => next.some((t) => t.id === id) ? id : next[0]?.id || null);
  }, []);

  React.useEffect(() => {
    syncTickets();
  }, [syncTickets]);

  React.useEffect(() => {
    const refresh = async () => {
      if (busy || !window.CKData?.loadCheapKeyzStore) return;
      await window.CKData.loadCheapKeyzStore();
      syncTickets();
    };
    const id = window.setInterval(refresh, 3000);
    return () => window.clearInterval(id);
  }, [busy, syncTickets]);

  const active = tickets.find((t) => t.id === activeId);
  const counts = {
    open: tickets.filter((t) => t.status === "open").length,
    pending: tickets.filter((t) => t.status === "pending").length,
    closed: tickets.filter((t) => t.status === "closed").length,
    all: tickets.length,
  };
  const list = tickets.filter((t) => tab === "all" || t.status === tab);

  const setStatus = async (id, status) => {
    setError("");
    setBusy(`status:${id}`);
    const previous = tickets;
    setTickets((ts) => ts.map((t) => (t.id === id ? { ...t, status, updated: "just now" } : t)));
    const res = await window.CKData.setTicketStatus(id, status);
    setBusy("");
    if (res.error) {
      setTickets(previous);
      setError(res.error.message || "Could not update ticket status");
      return;
    }
    syncTickets();
  };

  const send = async () => {
    if (!reply.trim() || active?.status === "closed") return;
    setError("");
    setBusy(`reply:${activeId}`);
    const message = reply.trim();
    const previous = tickets;
    setTickets((ts) => ts.map((t) => (t.id === activeId ? { ...t, thread: [...(t.thread || []), { from: "admin", t: "just now", body: message, authorName: adminProfile.name, avatar: adminProfile.avatar }], updated: "just now" } : t)));
    setReply("");
    const res = await window.CKData.replyToTicket(activeId, message, "admin");
    setBusy("");
    if (res.error) {
      setTickets(previous);
      setReply(message);
      setError(res.error.message || "Could not send reply");
      return;
    }
    syncTickets();
  };

  const prioColor = { high: "var(--down)", med: "var(--warn)", low: "var(--text-3)" };
  const labelize = (value) => String(value || "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="tkt">
      <style>{`
        .tkt { display: grid; grid-template-columns: 340px 1fr; gap: 18px; height: calc(100vh - 130px); min-height: 520px; }
        .tkt-list-wrap { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); display: flex; flex-direction: column; overflow: hidden; }
        .tkt-tabs { display: flex; padding: 6px; gap: 3px; border-bottom: 1px solid var(--border-soft); }
        .tkt-tab { flex: 1; padding: 8px 6px; border-radius: var(--r-sm); font-size: 12px; font-weight: 500; color: var(--text-3); transition: all 0.15s var(--ease); display: flex; align-items: center; justify-content: center; gap: 6px; }
        .tkt-tab.active { background: var(--surface-2); color: var(--text); }
        .tkt-tab .ct { font-family: var(--mono); font-size: 10.5px; padding: 1px 6px; border-radius: 8px; background: var(--surface-3); color: var(--text-2); }
        .tkt-tab.active .ct { background: var(--accent-soft); color: var(--accent-hi); }
        .tkt-list { overflow-y: auto; flex: 1; }
        .tkt-item { display: flex; gap: 11px; padding: 14px 16px; border-bottom: 1px solid var(--border-soft); cursor: pointer; transition: background 0.14s var(--ease); position: relative; }
        .tkt-item:hover { background: var(--surface-2); }
        .tkt-item.sel { background: var(--surface-2); }
        .tkt-item.sel::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--accent); }
        .tkt-av { width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center; font-weight: 700; font-size: 14px; color: #fff; flex-shrink: 0; overflow: hidden; }
        .tkt-av img, .tkt-msg-av img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .tkt-mid { flex: 1; min-width: 0; }
        .tkt-subj { font-size: 13.5px; font-weight: 600; letter-spacing: -0.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .tkt-prev { font-size: 12px; color: var(--text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
        .tkt-foot { display: flex; align-items: center; gap: 8px; margin-top: 6px; }
        .tkt-prio { font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.08em; text-transform: uppercase; padding: 2px 6px; border-radius: var(--r-xs); border: 1px solid var(--border-soft); }
        .tkt-id { font-family: var(--mono); font-size: 10.5px; color: var(--text-4); }
        .tkt-time { font-family: var(--mono); font-size: 10.5px; color: var(--text-4); margin-left: auto; }

        .tkt-thread-wrap { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); display: flex; flex-direction: column; overflow: hidden; }
        .tkt-thread-head { display: flex; align-items: center; gap: 14px; padding: 18px 22px; border-bottom: 1px solid var(--border-soft); }
        .tkt-thread-title { font-size: 16px; font-weight: 600; letter-spacing: -0.02em; }
        .tkt-thread-meta { font-family: var(--mono); font-size: 11.5px; color: var(--text-3); margin-top: 3px; }
        .tkt-statusctl { margin-left: auto; display: flex; gap: 6px; }
        .tkt-sbtn { font-size: 12px; font-weight: 500; padding: 7px 12px; border-radius: var(--r-sm); border: 1px solid var(--border); background: var(--surface-2); color: var(--text-3); transition: all 0.15s var(--ease); }
        .tkt-sbtn:hover { color: var(--text); border-color: var(--border-strong); }
        .tkt-sbtn.on-open { background: var(--down-bg); border-color: var(--down); color: var(--down); }
        .tkt-sbtn.on-pending { background: var(--warn-bg); border-color: var(--warn); color: var(--warn); }
        .tkt-sbtn.on-closed { background: var(--ok-bg); border-color: var(--ok); color: var(--ok); }

        .tkt-thread { flex: 1; overflow-y: auto; padding: 22px; display: flex; flex-direction: column; gap: 16px; }
        .tkt-msg { display: flex; gap: 12px; max-width: 80%; }
        .tkt-msg.admin { flex-direction: row-reverse; margin-left: auto; }
        .tkt-msg-av { width: 32px; height: 32px; border-radius: 9px; display: grid; place-items: center; font-weight: 700; font-size: 12px; color: #fff; flex-shrink: 0; }
        .tkt-bubble { padding: 12px 15px; border-radius: 14px; font-size: 13.5px; line-height: 1.55; }
        .tkt-msg.user .tkt-bubble { background: var(--surface-2); border: 1px solid var(--border-soft); border-top-left-radius: 4px; }
        .tkt-msg.admin .tkt-bubble { background: linear-gradient(180deg, var(--accent), var(--accent-dim)); color: var(--accent-ink); border-top-right-radius: 4px; }
        .tkt-msg-t { font-family: var(--mono); font-size: 10px; color: var(--text-4); margin-top: 5px; }
        .tkt-msg.admin .tkt-msg-t { text-align: right; }
        .tkt-msg-name { font-size: 11.5px; font-weight: 600; color: var(--text-3); margin-bottom: 5px; }
        .tkt-msg.admin .tkt-msg-name { text-align: right; color: var(--accent-hi); }

        .tkt-compose { padding: 16px 22px; border-top: 1px solid var(--border-soft); display: flex; gap: 11px; align-items: flex-end; }
        .tkt-compose textarea { flex: 1; resize: none; min-height: 44px; max-height: 120px; padding: 12px 14px; background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--r-sm); color: var(--text); font-family: inherit; font-size: 13.5px; line-height: 1.5; }
        .tkt-compose textarea:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
        .tkt-send { width: 44px; height: 44px; flex-shrink: 0; display: grid; place-items: center; border-radius: var(--r-sm); background: linear-gradient(180deg, var(--accent-hi), var(--accent)); color: var(--accent-ink); transition: all 0.15s var(--ease); }
        .tkt-send:hover { filter: brightness(1.1); transform: translateY(-1px); }
        .tkt-send:disabled, .tkt-sbtn:disabled { opacity: 0.58; cursor: not-allowed; transform: none; filter: none; }
        .tkt-closed-note { padding: 12px 22px 0; font-size: 12.5px; color: var(--ok); }
        .tkt-error { grid-column: 1 / -1; padding: 10px 12px; border-radius: var(--r-sm); color: var(--down); background: var(--down-bg); border: 1px solid color-mix(in srgb, var(--down) 45%, transparent); font-size: 12.5px; }
        .tkt-empty { flex: 1; display: grid; place-items: center; color: var(--text-4); font-size: 13.5px; }

        @media (max-width: 900px) { .tkt { grid-template-columns: 1fr; height: auto; } .tkt-thread-wrap { min-height: 460px; } }
      `}</style>

      {error && <div className="tkt-error">{error}</div>}

      {/* list */}
      <div className="tkt-list-wrap">
        <div className="tkt-tabs">
          {[{ id: "open", l: "Open" }, { id: "pending", l: "Pending" }, { id: "closed", l: "Closed" }, { id: "all", l: "All" }].map((t) => (
            <button key={t.id} className={`tkt-tab ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
              {t.l} <span className="ct">{counts[t.id]}</span>
            </button>
          ))}
        </div>
        <div className="tkt-list">
          {list.map((t) => {
            const thread = t.thread || [];
            const last = thread[thread.length - 1] || { from: "user", body: "" };
            return (
              <div key={t.id} className={`tkt-item ${t.id === activeId ? "sel" : ""}`} onClick={() => setActiveId(t.id)}>
                <TicketAvatar className="tkt-av" name={t.user} avatar={t.avatar || t.userAvatar} hue={t.hue} />
                <div className="tkt-mid">
                  <div className="tkt-subj">{t.subject}</div>
                  <div className="tkt-prev">{last.from === "admin" ? "You: " : ""}{last.body}</div>
                  <div className="tkt-foot">
                    <span className="tkt-prio" style={{ color: prioColor[t.priority], borderColor: prioColor[t.priority] }}>{labelize(t.priority)}</span>
                    <span className="tkt-id">#{t.id}</span>
                    <span className="tkt-time">{t.updated}</span>
                  </div>
                </div>
              </div>
            );
          })}
          {list.length === 0 && <div style={{ padding: 30, textAlign: "center", color: "var(--text-4)", fontSize: 13 }}>No {tab} tickets.</div>}
        </div>
      </div>

      {/* thread */}
      <div className="tkt-thread-wrap">
        {active ? (
          <>
            <div className="tkt-thread-head">
              <TicketAvatar className="tkt-av" name={active.user} avatar={active.avatar || active.userAvatar} hue={active.hue} />
              <div>
                <div className="tkt-thread-title">{active.subject}</div>
                <div className="tkt-thread-meta">{active.handle} · {active.product} · #{active.id}</div>
              </div>
              <div className="tkt-statusctl">
                {["open", "pending", "closed"].map((s) => (
                  <button
                    key={s}
                    className={`tkt-sbtn ${active.status === s ? "on-" + s : ""}`}
                    onClick={() => setStatus(active.id, s)}
                    disabled={busy === `status:${active.id}`}
                  >
                    {labelize(s)}
                  </button>
                ))}
              </div>
            </div>
            <div className="tkt-thread">
              {(active.thread || []).map((m, i) => (
                <div key={i} className={`tkt-msg ${m.from}`}>
                  <TicketAvatar
                    className="tkt-msg-av"
                    name={m.from === "admin" ? (m.authorName || adminProfile.name || "Support") : active.user}
                    avatar={m.from === "admin" ? (m.avatar || adminProfile.avatar) : (active.avatar || active.userAvatar)}
                    hue={m.from === "admin" ? null : active.hue}
                    admin={m.from === "admin"}
                  />
                  <div>
                    <div className="tkt-msg-name">{m.from === "admin" ? (m.authorName || adminProfile.name || "Support") : active.user}</div>
                    <div className="tkt-bubble">{m.body}</div>
                    <div className="tkt-msg-t">{m.t}</div>
                  </div>
                </div>
              ))}
            </div>
            {active.status === "closed" && <div className="tkt-closed-note"><Icon name="check" size={13} /> This ticket is closed. Replies are locked.</div>}
            <div className="tkt-compose">
              <textarea
                placeholder={active.status === "closed" ? "Closed tickets cannot receive replies." : "Type your reply..."}
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                disabled={active.status === "closed"}
                onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(); }}
              />
              <button className="tkt-send" onClick={send} disabled={active.status === "closed" || busy === `reply:${activeId}` || !reply.trim()} title="Send (Ctrl/Command+Enter)"><Icon name="arrow" size={18} /></button>
            </div>
          </>
        ) : (
          <div className="tkt-empty">Select a ticket to view the conversation.</div>
        )}
      </div>
    </div>
  );
}

function TicketAvatar({ className, name, avatar, hue = 285, admin = false }) {
  const initial = (String(name || "S")[0] || "S").toUpperCase();
  const background = admin
    ? "linear-gradient(150deg, var(--accent-hi), var(--accent-dim))"
    : `linear-gradient(150deg, oklch(0.62 0.19 ${hue || 285}), oklch(0.45 0.15 ${hue || 285}))`;
  return (
    <div className={className} style={{ background }}>
      {avatar ? <img src={avatar} alt={name || "User"} referrerPolicy="no-referrer" /> : initial}
    </div>
  );
}

Object.assign(window, { DashTickets });
