import React from 'react';

/* CheapKeyz - Admin · Appearance
   Customize colors, typography, site copy, background & effects.
   Reads/writes siteConfig (passed from AdminDashboard). Live mini-preview.
*/

function DashAppearance({ siteConfig, setSiteConfig }) {
  const [pane, setPane] = React.useState("theme");
  const [saveState, setSaveState] = React.useState("idle"); // idle | saving | saved | error
  const firstRun = React.useRef(true);

  const set = (group, key, val) => setSiteConfig((c) => ({ ...c, [group]: { ...c[group], [key]: val } }));
  const applyScheme = (s) => setSiteConfig((c) => ({ ...c, colors: { ...c.colors, ...colorSchemes[s] } }));
  const resetAppearance = () => { if (confirm("Reset appearance to defaults?")) setSiteConfig(getDefaultConfig()); };

  // Auto-save: debounce-persist appearance whenever it changes. No Save button.
  React.useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    setSaveState("saving");
    const t = setTimeout(async () => {
      const res = await window.CKData.saveAppearance(siteConfig);
      setSaveState(res?.error ? "error" : "saved");
      if (!res?.error) setTimeout(() => setSaveState("idle"), 1500);
    }, 700);
    return () => clearTimeout(t);
  }, [siteConfig]);

  const c = siteConfig.colors, t = siteConfig.typography, txt = siteConfig.siteText, bg = siteConfig.background, fx = siteConfig.effects;

  const previewBg = bgCSS(bg);
  const previewPattern = patternCSS(bg);
  const grade = `saturate(${fx.saturation}%) contrast(${fx.contrast}%) brightness(${fx.brightness}%) hue-rotate(${fx.hueRotate}deg)`;

  const panes = [
    { id: "theme", label: "Theme", icon: "sparkle" },
    { id: "type", label: "Typography", icon: "layers" },
    { id: "content", label: "Content", icon: "filter" },
    { id: "background", label: "Background", icon: "grid" },
    { id: "effects", label: "Effects", icon: "bolt" },
    { id: "advanced", label: "Custom CSS", icon: "gauge" },
  ];

  return (
    <div className="app-cfg">
      <style>{`
        .app-cfg { display: grid; grid-template-columns: 1fr 380px; gap: 22px; align-items: start; }
        .app-left { min-width: 0; }
        .app-panebar { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 20px; }
        .app-panebtn { display: flex; align-items: center; gap: 8px; padding: 9px 14px; border-radius: var(--r-sm); border: 1px solid var(--border-soft); background: var(--surface); color: var(--text-3); font-size: 13px; font-weight: 500; transition: all 0.15s var(--ease); }
        .app-panebtn:hover { color: var(--text); border-color: var(--border); }
        .app-panebtn.active { background: var(--accent-soft); border-color: var(--accent-line); color: var(--accent-hi); }

        .app-sec { background: var(--surface); border: 1px solid var(--border-soft); border-radius: var(--r-lg); padding: 22px; margin-bottom: 18px; }
        .app-sec-title { font-size: 14px; font-weight: 600; margin-bottom: 4px; }
        .app-sec-sub { font-size: 12.5px; color: var(--text-3); margin-bottom: 18px; }

        .app-schemes { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 10px; }
        .app-scheme { padding: 12px; border-radius: var(--r-sm); border: 1px solid var(--border); background: var(--surface-2); cursor: pointer; transition: all 0.15s var(--ease); }
        .app-scheme:hover { border-color: var(--border-strong); transform: translateY(-1px); }
        .app-scheme-dots { display: flex; gap: 5px; margin-bottom: 9px; }
        .app-scheme-dot { width: 18px; height: 18px; border-radius: 6px; }
        .app-scheme-name { font-size: 12px; font-weight: 500; color: var(--text-2); }
        .app-scheme-grouphead { display: flex; align-items: center; gap: 10px; margin: 22px 0 12px; font-size: 13px; font-weight: 600; color: var(--text-2); }
        .app-scheme-grouptag { font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--text-4); padding: 3px 7px; border: 1px solid var(--border-soft); border-radius: var(--r-xs); }
        .app-scheme.holiday:hover { border-color: var(--accent-line); }

        /* type selector grid */
        .app-typegrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 8px; }
        .app-typebtn { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 13px 8px; border-radius: var(--r-sm); border: 1px solid var(--border); background: var(--surface-2); color: var(--text-3); font-size: 12px; font-weight: 500; transition: all 0.15s var(--ease); }
        .app-typebtn:hover { color: var(--text); border-color: var(--border-strong); }
        .app-typebtn.active { background: var(--accent-soft); border-color: var(--accent-line); color: var(--accent-hi); }
        .app-typebtn-ic { font-size: 18px; line-height: 1; }
        .app-mini-label { font-size: 11px; font-weight: 500; color: var(--text-3); text-transform: uppercase; letter-spacing: 0.05em; margin: 18px 0 9px; }
        .app-gradpresets { display: grid; grid-template-columns: repeat(auto-fill, minmax(46px, 1fr)); gap: 8px; }
        .app-gradpreset { aspect-ratio: 1; border-radius: var(--r-sm); border: 1px solid var(--border-soft); cursor: pointer; transition: all 0.15s var(--ease); }
        .app-gradpreset:hover { transform: scale(1.08); border-color: var(--accent); }
        .app-colorrow3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 12px; margin-top: 16px; }
        .app-segrow { display: flex; gap: 6px; flex-wrap: wrap; }
        .app-seg2 { flex: 1; min-width: 56px; padding: 8px 10px; border-radius: var(--r-sm); border: 1px solid var(--border); background: var(--surface-2); color: var(--text-3); font-size: 12px; font-weight: 500; text-transform: capitalize; transition: all 0.15s var(--ease); }
        .app-seg2:hover { color: var(--text); } .app-seg2.on { background: var(--accent-soft); border-color: var(--accent-line); color: var(--accent-hi); }

        /* pattern picker */
        .app-patgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(78px, 1fr)); gap: 8px; }
        .app-patbtn { display: flex; flex-direction: column; gap: 6px; padding: 7px; border-radius: var(--r-sm); border: 1px solid var(--border); background: var(--surface-2); transition: all 0.15s var(--ease); }
        .app-patbtn:hover { border-color: var(--border-strong); }
        .app-patbtn.active { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
        .app-patswatch { display: block; height: 38px; border-radius: 7px; border: 1px solid var(--border-soft); background-color: var(--bg); }
        .app-patname { font-size: 11px; color: var(--text-3); text-align: center; }

        @keyframes appPrevFlow { 0%{background-position:0% 50%} 50%{background-position:100% 50%} 100%{background-position:0% 50%} }

        .app-colors { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px; }
        .app-color { }
        .app-color-label { font-size: 11.5px; color: var(--text-2); margin-bottom: 7px; text-transform: capitalize; }
        .app-color-swatch { display: flex; align-items: center; gap: 10px; padding: 7px; border-radius: var(--r-sm); border: 1px solid var(--border); background: var(--surface-2); }
        .app-color-chip { width: 34px; height: 34px; border-radius: 8px; border: 1px solid var(--border-soft); flex-shrink: 0; cursor: pointer; position: relative; overflow: hidden; }
        .app-color-chip input { position: absolute; inset: -4px; width: 150%; height: 150%; cursor: pointer; opacity: 0; }
        .app-color-hex { font-family: var(--mono); font-size: 11.5px; color: var(--text-3); text-transform: uppercase; }

        .app-slider-row { margin-bottom: 18px; }
        .app-slider-row:last-child { margin-bottom: 0; }
        .app-slider-head { display: flex; justify-content: space-between; margin-bottom: 9px; }
        .app-slider-name { font-size: 13px; color: var(--text-2); font-weight: 500; }
        .app-slider-val { font-family: var(--mono); font-size: 12px; color: var(--accent-hi); }
        .app-range { width: 100%; height: 6px; -webkit-appearance: none; appearance: none; background: var(--surface-3); border-radius: 3px; outline: none; }
        .app-range::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; border-radius: 50%; background: var(--accent); border: 2px solid var(--surface); cursor: pointer; box-shadow: 0 2px 8px oklch(0 0 0 / 0.4); }
        .app-range::-moz-range-thumb { width: 18px; height: 18px; border-radius: 50%; background: var(--accent); border: 2px solid var(--surface); cursor: pointer; }

        .app-fx-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 14px 0; border-bottom: 1px solid var(--border-soft); }
        .app-fx-row:last-child { border-bottom: none; }
        .app-fx-name { font-size: 13.5px; font-weight: 500; }
        .app-fx-desc { font-size: 12px; color: var(--text-3); margin-top: 2px; }
        .app-font-list { display: grid; gap: 8px; }
        .app-font-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 12px; border-radius: var(--r-sm); border: 1px solid var(--border); background: var(--surface-2); color: var(--text-2); transition: all 0.15s var(--ease); }
        .app-font-row:hover, .app-font-row.on { border-color: var(--accent-line); color: var(--text); background: var(--accent-soft); }
        .app-css-ref { padding: 12px 13px; margin-bottom: 12px; border-radius: var(--r-sm); background: var(--surface-2); border: 1px solid var(--border-soft); color: var(--text-3); font-size: 12px; line-height: 1.6; }
        .app-css-ref b { color: var(--text-2); }

        /* preview */
        .app-preview { position: sticky; top: 100px; }
        .app-prev-card { border: 1px solid var(--border); border-radius: var(--r-lg); overflow: hidden; }
        .app-prev-frame { padding: 22px; min-height: 280px; transition: all 0.25s var(--ease); }
        .app-prev-nav { display: flex; align-items: center; justify-content: space-between; margin-bottom: 22px; }
        .app-prev-brand { font-weight: 700; font-size: 14px; }
        .app-prev-pill { font-size: 10px; padding: 4px 10px; border-radius: 999px; font-family: var(--mono); }
        .app-prev-h1 { font-weight: 700; letter-spacing: -0.03em; line-height: 1.1; margin-bottom: 10px; }
        .app-prev-p { opacity: 0.7; margin-bottom: 18px; }
        .app-prev-btns { display: flex; gap: 10px; margin-bottom: 22px; }
        .app-prev-btn { padding: 9px 16px; border-radius: 10px; font-size: 12px; font-weight: 600; }
        .app-prev-tile { padding: 14px; border-radius: 12px; margin-top: 12px; }
        .app-prev-foot { padding: 12px 16px; font-size: 11px; font-family: var(--mono); border-top: 1px solid var(--border-soft); }

        @media (max-width: 1100px) { .app-cfg { grid-template-columns: 1fr; } .app-preview { position: static; } }
      `}</style>

      {/* LEFT - controls */}
      <div className="app-left">
        <div className="app-panebar">
          {panes.map((p) => (
            <button key={p.id} className={`app-panebtn ${pane === p.id ? "active" : ""}`} onClick={() => setPane(p.id)}>
              <Icon name={p.icon} size={15} /> {p.label}
            </button>
          ))}
          <span style={{ marginLeft: "auto" }}><SaveIndicator state={saveState} /></span>
          <button className="dsh-btn dsh-btn-ghost dsh-btn-sm" onClick={resetAppearance}><Icon name="refresh" size={14} /> Reset</button>
        </div>

        {/* THEME */}
        {pane === "theme" && (
          <>
            <div className="app-sec">
              <div className="app-sec-title">Color schemes</div>
              <div className="app-sec-sub">One-click presets. Tweak individual colors below.</div>
              <div className="app-schemes">
                {Object.entries(colorSchemes).filter(([n]) => !holidaySchemeNames.includes(n)).map(([name, sc]) => (
                  <div key={name} className="app-scheme" onClick={() => applyScheme(name)}>
                    <div className="app-scheme-dots">
                      <span className="app-scheme-dot" style={{ background: sc.accent }} />
                      <span className="app-scheme-dot" style={{ background: sc.surface }} />
                      <span className="app-scheme-dot" style={{ background: sc.bg }} />
                    </div>
                    <div className="app-scheme-name">{name}</div>
                  </div>
                ))}
              </div>

              <div className="app-scheme-grouphead">
                <span>🎉 Holiday</span>
                <span className="app-scheme-grouptag">seasonal</span>
              </div>
              <div className="app-schemes">
                {holidaySchemeNames.map((name) => {
                  const sc = colorSchemes[name];
                  return (
                    <div key={name} className="app-scheme holiday" onClick={() => applyScheme(name)}>
                      <div className="app-scheme-dots">
                        <span className="app-scheme-dot" style={{ background: sc.accent }} />
                        <span className="app-scheme-dot" style={{ background: sc.accentBright }} />
                        <span className="app-scheme-dot" style={{ background: sc.bg }} />
                      </div>
                      <div className="app-scheme-name">{name}</div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="app-sec">
              <div className="app-sec-title">Individual colors</div>
              <div className="app-sec-sub">Fine-tune every surface, accent and text tone.</div>
              <div className="app-colors">
                {Object.entries(c).map(([key, val]) => (
                  <div key={key} className="app-color">
                    <div className="app-color-label">{key.replace(/([A-Z])/g, " $1")}</div>
                    <div className="app-color-swatch">
                      <span className="app-color-chip" style={{ background: val }}>
                        <input type="color" value={val} onChange={(e) => set("colors", key, e.target.value)} />
                      </span>
                      <span className="app-color-hex">{val}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* TYPOGRAPHY */}
        {pane === "type" && (
          <div className="app-sec">
            <div className="app-sec-title">Typography</div>
            <div className="app-sec-sub">Fonts, sizes and rhythm across the site.</div>
            <div className="dsh-field">
              <label className="dsh-label">Font family</label>
              <div className="app-font-list">
                {fontFamilyOptions.map((font) => (
                  <button key={font.value} className={`app-font-row ${t.fontFamily === font.value ? "on" : ""}`} style={{ fontFamily: font.value }} onClick={() => set("typography", "fontFamily", font.value)}>
                    <span>{font.label}</span>
                    <span className="mono">Aa</span>
                  </button>
                ))}
              </div>
            </div>
            {[
              { key: "headingSize", name: "Heading size", min: 24, max: 56, step: 1, unit: "px" },
              { key: "bodySize", name: "Body size", min: 12, max: 20, step: 1, unit: "px" },
              { key: "letterSpacing", name: "Letter spacing", min: -0.05, max: 0.08, step: 0.005, unit: "em" },
              { key: "lineHeight", name: "Line height", min: 1.1, max: 2, step: 0.05, unit: "" },
            ].map((s) => (
              <div key={s.key} className="app-slider-row">
                <div className="app-slider-head">
                  <span className="app-slider-name">{s.name}</span>
                  <span className="app-slider-val">{t[s.key]}{s.unit}</span>
                </div>
                <input className="app-range" type="range" min={s.min} max={s.max} step={s.step} value={t[s.key]} onChange={(e) => set("typography", s.key, parseFloat(e.target.value))} />
              </div>
            ))}
            <div className="dsh-field" style={{ marginTop: 18 }}>
              <label className="dsh-label">Default weight</label>
              <select className="dsh-select" value={t.fontWeight} onChange={(e) => set("typography", "fontWeight", e.target.value)}>
                {[["300", "Light"], ["400", "Regular"], ["500", "Medium"], ["600", "Semibold"], ["700", "Bold"]].map(([v, l]) => <option key={v} value={v}>{l} ({v})</option>)}
              </select>
            </div>
          </div>
        )}

        {/* CONTENT */}
        {pane === "content" && (
          <div className="app-sec">
            <div className="app-sec-title">Site copy</div>
            <div className="app-sec-sub">Edit the headline text shown across the public site.</div>
            {[
              { key: "heroTitle", label: "Hero headline", area: true },
              { key: "heroSubtitle", label: "Hero subtitle", area: true },
              { key: "shopTitle", label: "Shop title", area: false },
              { key: "shopSubtitle", label: "Shop subtitle", area: false },
              { key: "announcement", label: "Announcement banner", area: true },
              { key: "footerNote", label: "Footer note", area: false },
            ].map((f) => (
              <div key={f.key} className="dsh-field">
                <label className="dsh-label">{f.label}</label>
                {f.area
                  ? <textarea className="dsh-textarea" style={{ minHeight: 64 }} value={txt[f.key] || ""} onChange={(e) => set("siteText", f.key, e.target.value)} />
                  : <input className="dsh-input" value={txt[f.key] || ""} onChange={(e) => set("siteText", f.key, e.target.value)} />
                }
              </div>
            ))}
          </div>
        )}

        {/* BACKGROUND */}
        {pane === "background" && (
          <>
            <div className="app-sec">
              <div className="app-sec-title">Background style</div>
              <div className="app-sec-sub">How the page backdrop is painted.</div>
              <div className="app-typegrid">
                {[
                  { v: "solid", l: "Solid", ic: "■" },
                  { v: "gradient", l: "Linear", ic: "◧" },
                  { v: "radial", l: "Radial", ic: "◉" },
                  { v: "conic", l: "Conic", ic: "◔" },
                  { v: "mesh", l: "Mesh", ic: "❋" },
                  { v: "animated", l: "Animated", ic: "✦" },
                  { v: "image", l: "Image", ic: "▦" },
                ].map((o) => (
                  <button key={o.v} className={`app-typebtn ${bg.type === o.v ? "active" : ""}`} onClick={() => set("background", "type", o.v)}>
                    <span className="app-typebtn-ic">{o.ic}</span>{o.l}
                  </button>
                ))}
              </div>

              {/* gradient presets */}
              {bg.type !== "solid" && bg.type !== "image" && (
                <>
                  <div className="app-mini-label">Quick presets</div>
                  <div className="app-gradpresets">
                    {gradientPresets.map((g, i) => (
                      <button key={i} className="app-gradpreset" title={g.name}
                        style={{ background: `linear-gradient(135deg, ${g.c1}, ${g.c2})` }}
                        onClick={() => { set("background", "color1", g.c1); set("background", "color2", g.c2); set("background", "color3", g.c3 || g.c2); }} />
                    ))}
                  </div>
                </>
              )}

              {/* colors */}
              {bg.type !== "image" && (
                <div className="app-colorrow3">
                  <div><div className="app-color-label">Color 1</div><div className="app-color-swatch"><span className="app-color-chip" style={{ background: bg.color1 }}><input type="color" value={bg.color1} onChange={(e) => set("background", "color1", e.target.value)} /></span><span className="app-color-hex">{bg.color1}</span></div></div>
                  {bg.type !== "solid" && <div><div className="app-color-label">Color 2</div><div className="app-color-swatch"><span className="app-color-chip" style={{ background: bg.color2 }}><input type="color" value={bg.color2} onChange={(e) => set("background", "color2", e.target.value)} /></span><span className="app-color-hex">{bg.color2}</span></div></div>}
                  {(bg.type === "mesh" || bg.type === "conic" || bg.type === "animated") && <div><div className="app-color-label">Color 3</div><div className="app-color-swatch"><span className="app-color-chip" style={{ background: bg.color3 }}><input type="color" value={bg.color3} onChange={(e) => set("background", "color3", e.target.value)} /></span><span className="app-color-hex">{bg.color3}</span></div></div>}
                </div>
              )}

              {/* type-specific controls */}
              {(bg.type === "gradient" || bg.type === "conic") && (
                <div className="app-slider-row" style={{ marginTop: 16 }}>
                  <div className="app-slider-head"><span className="app-slider-name">Angle</span><span className="app-slider-val">{bg.gradientAngle}°</span></div>
                  <input className="app-range" type="range" min="0" max="360" value={bg.gradientAngle} onChange={(e) => set("background", "gradientAngle", parseInt(e.target.value))} />
                </div>
              )}
              {bg.type === "radial" && (
                <div className="dsh-field" style={{ marginTop: 16 }}>
                  <label className="dsh-label">Origin</label>
                  <div className="app-segrow">
                    {["top", "center", "bottom", "left", "right"].map((p) => (
                      <button key={p} className={`app-seg2 ${bg.radialPos === p ? "on" : ""}`} onClick={() => set("background", "radialPos", p)}>{p}</button>
                    ))}
                  </div>
                </div>
              )}
              {bg.type === "animated" && (
                <div className="app-slider-row" style={{ marginTop: 16 }}>
                  <div className="app-slider-head"><span className="app-slider-name">Flow speed</span><span className="app-slider-val">{bg.animatedSpeed}s</span></div>
                  <input className="app-range" type="range" min="3" max="30" value={bg.animatedSpeed} onChange={(e) => set("background", "animatedSpeed", parseInt(e.target.value))} />
                </div>
              )}
              {bg.type === "image" && (
                <>
                  <div className="dsh-field" style={{ marginTop: 14 }}><label className="dsh-label">Image URL</label><input className="dsh-input" placeholder="https://…" value={bg.imageUrl} onChange={(e) => set("background", "imageUrl", e.target.value)} /></div>
                  <div className="app-slider-row"><div className="app-slider-head"><span className="app-slider-name">Blur</span><span className="app-slider-val">{bg.imageBlur}px</span></div><input className="app-range" type="range" min="0" max="30" value={bg.imageBlur} onChange={(e) => set("background", "imageBlur", parseInt(e.target.value))} /></div>
                  <div className="app-slider-row"><div className="app-slider-head"><span className="app-slider-name">Darken overlay</span><span className="app-slider-val">{bg.imageDim}%</span></div><input className="app-range" type="range" min="0" max="90" value={bg.imageDim} onChange={(e) => set("background", "imageDim", parseInt(e.target.value))} /></div>
                </>
              )}
            </div>

            {/* PATTERN OVERLAY */}
            <div className="app-sec">
              <div className="app-sec-title">Pattern overlay</div>
              <div className="app-sec-sub">A repeating texture drawn on top of the backdrop.</div>
              <div className="app-patgrid">
                {[
                  { v: "none", l: "None" }, { v: "dots", l: "Dots" }, { v: "grid", l: "Grid" },
                  { v: "linesH", l: "H-Lines" }, { v: "linesV", l: "V-Lines" }, { v: "diagonal", l: "Diagonal" },
                  { v: "crosshatch", l: "Crosshatch" }, { v: "checker", l: "Checker" }, { v: "plus", l: "Plus" },
                  { v: "waves", l: "Waves" }, { v: "noise", l: "Noise" },
                ].map((o) => (
                  <button key={o.v} className={`app-patbtn ${bg.pattern === o.v ? "active" : ""}`} onClick={() => set("background", "pattern", o.v)}>
                    <span className="app-patswatch" style={patternSwatch(o.v, bg.patternColor)} />
                    <span className="app-patname">{o.l}</span>
                  </button>
                ))}
              </div>
              {bg.pattern !== "none" && (
                <>
                  <div className="app-colorrow3" style={{ marginTop: 16 }}>
                    <div><div className="app-color-label">Pattern color</div><div className="app-color-swatch"><span className="app-color-chip" style={{ background: bg.patternColor }}><input type="color" value={bg.patternColor} onChange={(e) => set("background", "patternColor", e.target.value)} /></span><span className="app-color-hex">{bg.patternColor}</span></div></div>
                  </div>
                  <div className="app-slider-row"><div className="app-slider-head"><span className="app-slider-name">Scale</span><span className="app-slider-val">{bg.patternSize}px</span></div><input className="app-range" type="range" min="8" max="60" value={bg.patternSize} onChange={(e) => set("background", "patternSize", parseInt(e.target.value))} /></div>
                  <div className="app-slider-row"><div className="app-slider-head"><span className="app-slider-name">Opacity</span><span className="app-slider-val">{Math.round(bg.patternOpacity * 100)}%</span></div><input className="app-range" type="range" min="0" max="0.18" step="0.01" value={Math.min(bg.patternOpacity, 0.18)} onChange={(e) => set("background", "patternOpacity", parseFloat(e.target.value))} /></div>
                </>
              )}
            </div>
          </>
        )}

        {/* EFFECTS */}
        {pane === "effects" && (
          <>
            <div className="app-sec">
              <div className="app-sec-title">Surface &amp; texture</div>
              <div className="app-sec-sub">Treatments applied to cards, nav and the whole page.</div>
              {[
                { key: "glassNav", name: "Frosted glass nav", desc: "Blur the backdrop behind the top bar" },
                { key: "gradientBorders", name: "Gradient borders", desc: "Accent-tinted borders on cards" },
                { key: "meshGlow", name: "Ambient mesh glow", desc: "Soft colored light blooms behind content" },
                { key: "grain", name: "Film grain", desc: "Subtle noise texture over everything" },
                { key: "scanlines", name: "Scanlines", desc: "Retro CRT horizontal lines" },
                { key: "vignette", name: "Vignette", desc: "Darkened screen edges" },
              ].map((f) => (
                <div key={f.key} className="app-fx-row">
                  <div><div className="app-fx-name">{f.name}</div><div className="app-fx-desc">{f.desc}</div></div>
                  <div className={`dsh-toggle ${fx[f.key] ? "on" : ""}`} onClick={() => set("effects", f.key, !fx[f.key])} />
                </div>
              ))}
            </div>

            <div className="app-sec">
              <div className="app-sec-title">Motion &amp; interaction</div>
              <div className="app-sec-sub">How things move and respond.</div>
              {[
                { key: "animations", name: "Entrance animations", desc: "Fade & slide content in on load" },
                { key: "cardHoverLift", name: "Card hover lift", desc: "Cards rise on hover" },
                { key: "shimmer", name: "Shimmer on hover", desc: "Light sweep across cards & buttons" },
                { key: "cursorGlow", name: "Cursor spotlight", desc: "A soft glow follows the pointer" },
                { key: "parallax", name: "Parallax hero", desc: "Background drifts as you scroll" },
                { key: "smoothScroll", name: "Smooth scrolling", desc: "Eased scroll behaviour" },
              ].map((f) => (
                <div key={f.key} className="app-fx-row">
                  <div><div className="app-fx-name">{f.name}</div><div className="app-fx-desc">{f.desc}</div></div>
                  <div className={`dsh-toggle ${fx[f.key] ? "on" : ""}`} onClick={() => set("effects", f.key, !fx[f.key])} />
                </div>
              ))}
            </div>

            <div className="app-sec">
              <div className="app-sec-title">Accent &amp; glow</div>
              <div className="app-sec-sub">Make the brand color pop.</div>
              {[
                { key: "glowButtons", name: "Glowing buttons", desc: "Accent halo on primary buttons" },
                { key: "neonText", name: "Neon headings", desc: "Glowing accent text on titles" },
              ].map((f) => (
                <div key={f.key} className="app-fx-row">
                  <div><div className="app-fx-name">{f.name}</div><div className="app-fx-desc">{f.desc}</div></div>
                  <div className={`dsh-toggle ${fx[f.key] ? "on" : ""}`} onClick={() => set("effects", f.key, !fx[f.key])} />
                </div>
              ))}
              {[
                { key: "glowIntensity", name: "Glow intensity", min: 0, max: 100, step: 1, unit: "%" },
                { key: "shadowDepth", name: "Shadow depth", min: 0, max: 100, step: 1, unit: "%" },
                { key: "borderWidth", name: "Border width", min: 0, max: 3, step: 0.5, unit: "px" },
              ].map((s) => (
                <div key={s.key} className="app-slider-row">
                  <div className="app-slider-head"><span className="app-slider-name">{s.name}</span><span className="app-slider-val">{fx[s.key]}{s.unit}</span></div>
                  <input className="app-range" type="range" min={s.min} max={s.max} step={s.step} value={fx[s.key]} onChange={(e) => set("effects", s.key, parseFloat(e.target.value))} />
                </div>
              ))}
            </div>

            <div className="app-sec">
              <div className="app-sec-title">Color grading &amp; shape</div>
              <div className="app-sec-sub">Global filters applied to the entire site.</div>
              {[
                { key: "animationSpeed", name: "Animation speed", min: 0.3, max: 2.5, step: 0.1, unit: "×" },
                { key: "saturation", name: "Saturation", min: 0, max: 200, step: 1, unit: "%" },
                { key: "contrast", name: "Contrast", min: 70, max: 140, step: 1, unit: "%" },
                { key: "brightness", name: "Brightness", min: 70, max: 130, step: 1, unit: "%" },
                { key: "hueRotate", name: "Hue rotate", min: 0, max: 360, step: 1, unit: "°" },
                { key: "radius", name: "Corner radius", min: 0, max: 28, step: 1, unit: "px" },
                { key: "grainAmount", name: "Grain amount", min: 0, max: 20, step: 1, unit: "%" },
                { key: "vignetteStrength", name: "Vignette strength", min: 10, max: 90, step: 1, unit: "%" },
              ].map((s) => (
                <div key={s.key} className="app-slider-row">
                  <div className="app-slider-head"><span className="app-slider-name">{s.name}</span><span className="app-slider-val">{fx[s.key]}{s.unit}</span></div>
                  <input className="app-range" type="range" min={s.min} max={s.max} step={s.step} value={fx[s.key]} onChange={(e) => set("effects", s.key, parseFloat(e.target.value))} />
                </div>
              ))}
              <button className="dsh-btn dsh-btn-ghost dsh-btn-sm" style={{ marginTop: 6 }} onClick={() => { ["saturation","contrast","brightness"].forEach(k=>set("effects",k,100)); set("effects","hueRotate",0); }}><Icon name="refresh" size={13} /> Reset color grading</button>
            </div>
          </>
        )}

        {/* ADVANCED */}
        {pane === "advanced" && (
          <div className="app-sec">
            <div className="app-sec-title">Custom CSS</div>
            <div className="app-sec-sub">Inject raw CSS for full control. Applied site-wide.</div>
            <div className="app-css-ref">
              <b>Hooks:</b> #scrollroot, .card, .btn, .btn-accent, .display, .status, .spec-pill, .ck-appearance, .ck-content, .ck-main, .ck-backdrop, .dsh-card, .dsh-btn, .dsh-top, .dsh-navitem, .prd-card, .tkt-item.
              <br />
              <b>Variables:</b> --accent, --accent-hi, --accent-dim, --accent-soft, --bg, --surface, --surface-2, --surface-3, --text, --text-2, --text-3, --border, --r, --r-sm, --sh, --ck-heading-size.
            </div>
            <textarea className="dsh-textarea" style={{ fontFamily: "var(--mono)", fontSize: 12.5, minHeight: 260 }} value={siteConfig.advanced.customCSS} onChange={(e) => set("advanced", "customCSS", e.target.value)} placeholder={"#scrollroot .btn-accent { text-transform: uppercase; }\n#scrollroot .card { border-color: var(--accent-line); }\n#scrollroot { --custom-focus: var(--accent); }"} />
          </div>
        )}
      </div>

      {/* RIGHT - live preview */}
      <div className="app-preview">
        <div className="app-sec" style={{ padding: 16, marginBottom: 14 }}>
          <div className="row between">
            <span className="eyebrow">Live preview</span>
            <span className="status ok"><span className="dot" />Synced</span>
          </div>
        </div>
        <div className="app-prev-card" style={{ fontFamily: t.fontFamily, filter: grade }}>
          <div className="app-prev-frame" style={{
            position: "relative",
            background: previewBg,
            backgroundSize: bg.type === "animated" ? "300% 300%" : "auto",
            animation: bg.type === "animated" ? `appPrevFlow ${bg.animatedSpeed}s ease infinite` : "none",
            color: c.text,
          }}>
            {/* pattern layer */}
            {previewPattern && <div style={{ position: "absolute", inset: 0, pointerEvents: "none", ...previewPattern }} />}
            {/* mesh glow */}
            {fx.meshGlow && <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: `radial-gradient(40% 50% at 80% 10%, ${hexA(c.accent, 0.35)}, transparent), radial-gradient(40% 50% at 10% 90%, ${hexA(c.accentBright, 0.25)}, transparent)` }} />}
            {/* scanlines */}
            {fx.scanlines && <div style={{ position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0, rgba(0,0,0,0.18) 1px, transparent 1px, transparent 3px)" }} />}
            {/* grain */}
            {(fx.grain || bg.grain) && <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: (fx.grainAmount || 6) / 100, backgroundImage: NOISE_URI }} />}
            {/* vignette */}
            {(fx.vignette || bg.vignette) && <div style={{ position: "absolute", inset: 0, pointerEvents: "none", boxShadow: `inset 0 0 ${(bg.vignetteStrength || fx.vignetteStrength)}px ${(bg.vignetteStrength || fx.vignetteStrength) / 1.5}px rgba(0,0,0,0.7)` }} />}

            <div style={{ position: "relative" }}>
              <div className="app-prev-nav" style={fx.glassNav ? { backdropFilter: "blur(6px)", background: hexA(c.surface, 0.4), margin: "-22px -22px 16px", padding: "12px 22px", borderBottom: `1px solid ${hexA(c.border, 0.6)}` } : null}>
                <span className="app-prev-brand" style={{ color: c.text }}>{storeName()}</span>
                <span className="app-prev-pill" style={{ background: hexA(c.accent, 0.16), color: c.accentBright, border: `1px solid ${hexA(c.accent, 0.4)}` }}>SALE</span>
              </div>
              <div className="app-prev-h1" style={{ fontSize: t.headingSize * 0.62, letterSpacing: t.letterSpacing + "em", color: fx.neonText ? c.accentBright : c.text, textShadow: fx.neonText ? `0 0 ${8 + fx.glowIntensity / 5}px ${hexA(c.accent, 0.8)}` : "none" }}>{txt.heroTitle}</div>
              <div className="app-prev-p" style={{ fontSize: t.bodySize * 0.92, color: c.textSecondary, lineHeight: t.lineHeight }}>{txt.heroSubtitle}</div>
              <div className="app-prev-btns">
                <span className="app-prev-btn" style={{ background: c.accent, color: accentInkFor(c.accent, c.accentBright, c.accentDim), borderRadius: fx.radius * 0.7, boxShadow: fx.glowButtons ? `0 6px ${10 + fx.glowIntensity / 3}px -6px ${hexA(c.accent, 0.4 + fx.glowIntensity / 150)}` : "none" }}>Get started</span>
                <span className="app-prev-btn" style={{ background: c.surface2, color: c.text, borderRadius: fx.radius * 0.7, border: `${fx.borderWidth}px solid ${fx.gradientBorders ? hexA(c.accent, 0.5) : c.border}` }}>Browse</span>
              </div>
              <div className="app-prev-tile" style={{ background: c.surface, border: `${fx.borderWidth}px solid ${fx.gradientBorders ? hexA(c.accent, 0.4) : c.border}`, borderRadius: fx.radius, boxShadow: `0 ${6 + fx.shadowDepth / 6}px ${14 + fx.shadowDepth / 4}px -10px rgba(0,0,0,${0.2 + fx.shadowDepth / 300})` }}>
                <div className="row between">
                  <span style={{ fontWeight: 600, fontSize: 13, color: c.text }}>Serotonin</span>
                  <span style={{ fontSize: 10, color: c.success }}>● Undetected</span>
                </div>
                <div style={{ fontSize: 11, color: c.textTertiary, marginTop: 4 }}>Flagship executor · from $1.99</div>
              </div>
            </div>
          </div>
          <div className="app-prev-foot" style={{ background: c.surface, color: c.textTertiary, borderColor: c.border }}>{txt.footerNote}</div>
        </div>
        <div style={{ fontSize: 11.5, color: "var(--text-4)", marginTop: 12, textAlign: "center" }}>Changes auto-save to your browser.</div>
      </div>
    </div>
  );
}

/* hex (#rrggbb) + alpha 0..1 -> rgba() */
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

/* ---- gradient presets ---- */
const gradientPresets = [
  { name: "Charcoal", c1: "#161519", c2: "#1f1e24" },
  { name: "Aurora", c1: "#0f172a", c2: "#3b0764", c3: "#0c4a6e" },
  { name: "Sunset", c1: "#2d1b0e", c2: "#7c2d12", c3: "#b91c1c" },
  { name: "Ocean", c1: "#0c1620", c2: "#0e3a5f", c3: "#0891b2" },
  { name: "Grape", c1: "#1a0b2e", c2: "#3b0764", c3: "#7c3aed" },
  { name: "Emerald", c1: "#0c1713", c2: "#064e3b", c3: "#059669" },
  { name: "Rose", c1: "#1a0b13", c2: "#831843", c3: "#db2777" },
  { name: "Mint", c1: "#0a1f1c", c2: "#134e4a", c3: "#2dd4bf" },
  { name: "Ember", c1: "#1a0e0a", c2: "#7c2d12", c3: "#f97316" },
  { name: "Indigo", c1: "#0a0e2a", c2: "#1e1b4b", c3: "#4f46e5" },
  { name: "Slate", c1: "#0f1419", c2: "#1e293b", c3: "#475569" },
  { name: "Cosmos", c1: "#0d0221", c2: "#240046", c3: "#5a189a" },
];

const fontFamilyOptions = [
  { label: "Geist (default)", value: "Geist, system-ui, sans-serif" },
  { label: "Inter", value: "'Inter', system-ui, sans-serif" },
  { label: "Manrope", value: "'Manrope', system-ui, sans-serif" },
  { label: "Sora", value: "'Sora', system-ui, sans-serif" },
  { label: "Outfit", value: "'Outfit', system-ui, sans-serif" },
  { label: "Plus Jakarta Sans", value: "'Plus Jakarta Sans', system-ui, sans-serif" },
  { label: "DM Sans", value: "'DM Sans', system-ui, sans-serif" },
  { label: "Urbanist", value: "'Urbanist', system-ui, sans-serif" },
  { label: "Space Grotesk", value: "'Space Grotesk', system-ui, sans-serif" },
  { label: "IBM Plex Sans", value: "'IBM Plex Sans', system-ui, sans-serif" },
  { label: "Work Sans", value: "'Work Sans', system-ui, sans-serif" },
  { label: "Montserrat", value: "'Montserrat', system-ui, sans-serif" },
  { label: "Poppins", value: "'Poppins', system-ui, sans-serif" },
  { label: "Playfair Display (serif)", value: "'Playfair Display', Georgia, serif" },
  { label: "Lora (serif)", value: "'Lora', Georgia, serif" },
  { label: "Merriweather (serif)", value: "'Merriweather', Georgia, serif" },
  { label: "Georgia (serif)", value: "Georgia, 'Times New Roman', serif" },
  { label: "JetBrains Mono", value: "'JetBrains Mono', ui-monospace, monospace" },
  { label: "Fira Code", value: "'Fira Code', ui-monospace, monospace" },
  { label: "Helvetica", value: "'Helvetica Neue', Helvetica, sans-serif" },
];

/* ---- background CSS from config ---- */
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

/* ---- pattern -> inline style object (backgroundImage + size) ---- */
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

/* ---- tiny pattern preview swatch for the picker button ---- */
function patternSwatch(v, color) {
  const c = hexA(color, 0.9);
  const base = { backgroundColor: "var(--bg)" };
  const m = {
    none: { background: "var(--surface-3)" },
    dots: { backgroundImage: `radial-gradient(${c} 1.4px, transparent 1.4px)`, backgroundSize: "7px 7px", ...base },
    grid: { backgroundImage: `linear-gradient(${c} 1px, transparent 1px), linear-gradient(90deg, ${c} 1px, transparent 1px)`, backgroundSize: "7px 7px", ...base },
    linesH: { backgroundImage: `repeating-linear-gradient(0deg, ${c} 0 1px, transparent 1px 6px)`, ...base },
    linesV: { backgroundImage: `repeating-linear-gradient(90deg, ${c} 0 1px, transparent 1px 6px)`, ...base },
    diagonal: { backgroundImage: `repeating-linear-gradient(45deg, ${c} 0 1px, transparent 1px 6px)`, ...base },
    crosshatch: { backgroundImage: `repeating-linear-gradient(45deg, ${c} 0 1px, transparent 1px 6px), repeating-linear-gradient(-45deg, ${c} 0 1px, transparent 1px 6px)`, ...base },
    checker: { backgroundImage: `conic-gradient(${c} 25%, transparent 0 50%, ${c} 0 75%, transparent 0)`, backgroundSize: "8px 8px", ...base },
    plus: { backgroundImage: `linear-gradient(${c} 2px, transparent 2px), linear-gradient(90deg, ${c} 2px, transparent 2px)`, backgroundSize: "9px 9px", backgroundPosition: "center", ...base },
    waves: { backgroundImage: `radial-gradient(circle at 50% 100%, transparent 3px, ${c} 3px, ${c} 3.5px, transparent 3.5px)`, backgroundSize: "9px 9px", ...base },
    noise: { backgroundImage: NOISE_URI, backgroundColor: "var(--bg)" },
  };
  return m[v] || base;
}

const NOISE_URI = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")";

Object.assign(window, { DashAppearance });
