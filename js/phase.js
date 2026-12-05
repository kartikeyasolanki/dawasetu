/* DawaSetu · Phase 2 and Phase 3 modules (working previews on synthetic data)
   Phase 2: vaccines & cold chain, blood banks, climate-aware planning, smarter forecasts
   Phase 3: Jan Aushadhi Kendras, Maharashtra state view
   Every module reuses the same idea as the core engine: forecast need, share nearest-first, buy last. */
(function () {
  "use strict";
  const { D, G } = DS;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const fmt = DS.fmt;

  // ---------- helpers ----------
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const km = (a, b) => { const R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r;
    const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2; return 1.3 * 2 * R * Math.asin(Math.sqrt(x)); };
  const TALUKAS = [...new Set(D.phcs.map(p => p.taluka))];
  const centroid = t => { const ps = D.phcs.filter(p => p.taluka === t); return { lat: ps.reduce((s, p) => s + p.lat, 0) / ps.length, lon: ps.reduce((s, p) => s + p.lon, 0) / ps.length }; };
  const kpi = (l, v, sub, color) => `<div class="kpi"><div class="bar" style="background:${color}"></div><div class="l">${l}</div><div class="v num">${v}</div><div class="d good">${sub || ""}</div></div>`;
  const note = t => `<div class="phnote"><span class="tag saffron">Preview</span> ${t}</div>`;
  const palBox = () => DS.bboxOf(G.palghar, .06);
  // small Palghar map: points [{id,lat,lon,cls,r,label}], arcs [{a,b,cls}]
  function palMap(id, points, arcs, opts) {
    opts = opts || {}; const box = palBox(); const r0 = box[2] / 95;
    const talukaLbl = TALUKAS.map(t => { const c = centroid(t); const [x, y] = DS.proj(c.lon, c.lat); return `<text x="${x}" y="${y + r0 * 3.2}" text-anchor="middle" style="font-size:${(r0 * 1.7).toFixed(3)}px;opacity:.55;letter-spacing:.08em">${t.toUpperCase()}</text>`; }).join("");
    return `<svg class="map pmap" id="${id}" viewBox="${box.join(" ")}" preserveAspectRatio="xMidYMid meet">
      <path class="pal" d="${DS.pathOf(G.palghar)}"/>${talukaLbl}
      <g>${(arcs || []).map(a => `<path class="arc ${a.cls || ""}" pathLength="100" d="${DS.arcPath(a.a, a.b, .22)}"/>`).join("")}</g>
      <g>${points.map(p => { const [x, y] = DS.proj(p.lon, p.lat); return `<g data-id="${p.id}" style="cursor:pointer"><circle class="pt ${p.cls || ""}" cx="${x}" cy="${y}" r="${r0 * (p.r || 1)}"/>${p.label ? `<text x="${x}" y="${y - r0 * 1.6}" text-anchor="middle" style="font-size:${(r0 * 1.5).toFixed(3)}px">${p.label}</text>` : ""}</g>`; }).join("")}</g>
    </svg>`;
  }
  function greedy(short, spare, maxKm, keyFn) {
    // short: [{node, qty, key}], spare: [{node, qty, key, exp}] → transfers nearest first, earliest expiry first
    const out = [];
    short.sort((a, b) => b.qty - a.qty);
    for (const s of short) {
      const c = spare.filter(x => x.qty > 0 && keyFn(x, s)).map(x => Object.assign(x, { d: km(x.node, s.node) })).filter(x => x.d <= maxKm)
        .sort((a, b) => (a.d - b.d) || ((a.exp || 0) - (b.exp || 0)));
      for (const x of c) { if (s.qty <= 0) break; const q = Math.min(s.qty, x.qty); x.qty -= q; s.qty -= q; out.push({ from: x.node, to: s.node, qty: q, km: x.d, key: x.key, exp: x.exp, item: x }); }
    }
    return out;
  }

  // =====================================================================
  // PHASE 2 · 1. VACCINES & COLD CHAIN (eVIN-style data)
  // =====================================================================
  const VAX = [["BCG", 10, false], ["OPV", 20, false], ["Pentavalent", 10, true], ["MR", 5, false], ["Rotavirus", 5, true], ["Td", 10, true], ["fIPV", 5, true], ["PCV", 4, true]];
  let coldSel = null, coldRun = false, coldVax = -1;
  function coldData() {
    const R = rng(2027); const ccps = D.phcs.filter((p, i) => i % 3 === 0).concat([{ id: "DVS", name: "District Vaccine Store", taluka: "Palghar", lat: 19.70, lon: 72.77, pop: 0 }]);
    const pts = ccps.map(p => {
      const temps = []; const freeze = R() < .18, heat = R() < .2;
      for (let d = 0; d < 14; d++) { let t = 4.2 + R() * 2.6; if (freeze && d === 9) t = .6 + R(); if (heat && d === 5) t = 9.2 + R() * 2; temps.push(+t.toFixed(1)); }
      const vax = VAX.map(([n, dpv, fs], vi) => {
        const births = p.id === "DVS" ? 0 : p.pop / 1000 * 18 / 12;            // births per month
        const need = Math.round(births * (n === "OPV" ? 4 : n === "Pentavalent" || n === "PCV" ? 3 : n === "Td" ? 2.4 : 1.3) / dpv * 1.25); // vials per month incl. wastage
        const vials = p.id === "DVS" ? Math.round(60 + R() * 80) : Math.round(need * (R() < .3 ? .25 + R() * .4 : R() < .5 ? 2.2 + R() * 1.6 : .9 + R() * .6));
        const exp = Math.round(25 + R() * 260), vvm = R() < .08 ? 3 : R() < .3 ? 2 : 1;
        const blocked = vvm >= 3 || (fs && temps.some(t => t < 2)) ? vials : 0;
        return { n, dpv, fs, need, vials, exp, vvm, blocked, usable: vials - blocked };
      });
      return Object.assign({}, p, { temps, freeze, heat, vax });
    });
    return pts;
  }
  function renderCold(el) {
    const pts = coldData();
    const short = [], spare = [];
    pts.forEach(p => p.vax.forEach((v, vi) => {
      if (coldVax >= 0 && vi !== coldVax) return;
      if (p.id !== "DVS" && v.usable < v.need) short.push({ node: p, qty: v.need - v.usable, key: vi });
      const keep = p.id === "DVS" ? 0 : Math.ceil(v.need * 1.5);
      if (v.usable > keep && v.exp > 30) spare.push({ node: p, qty: v.usable - keep, key: vi, exp: v.exp });
    }));
    const shortDoses = short.reduce((s, x) => s + x.qty * VAX[x.key][1], 0);
    const plan = greedy(short.map(x => Object.assign({}, x)), spare, 45, (a, b) => a.key === b.key);
    const moved = plan.reduce((s, t) => s + t.qty * VAX[t.key][1], 0);
    const blocked = pts.reduce((s, p) => s + p.vax.filter((v, vi) => coldVax < 0 || vi === coldVax).reduce((a, v) => a + v.blocked, 0), 0);
    const excur = pts.filter(p => p.freeze || p.heat).length;
    const shown = coldRun ? plan : [];
    el.innerHTML = note("Phase 2 · Same engine on vaccine data in the format of eVIN (India's electronic vaccine intelligence network). Synthetic numbers.") + `
      <div class="kpis">${kpi("Cold-chain points", pts.length, "PHCs + district store", "var(--blue)")}${kpi("Doses short this month", fmt(shortDoses), coldRun ? "↓ " + Math.round(100 * Math.min(1, moved / Math.max(1, shortDoses))) + "% covered by sharing" : "before sharing", "var(--red)")}
      ${kpi("Vials blocked by VVM or temperature", fmt(blocked), "never moved, never used", "var(--violet)")}${kpi("Temperature excursions (14 days)", excur, "points flagged for checks", "var(--saffron)")}</div>
      <div class="cmd">
        <div class="card mapcard" style="min-height:440px"><div class="maphead"><span class="crumb">Cold-chain network · Palghar</span><span style="flex:1"></span>
          <select id="vaxSel"><option value="-1">All vaccines</option>${VAX.map((v, i) => `<option value="${i}" ${i === coldVax ? "selected" : ""}>${v[0]}</option>`).join("")}</select></div>
          ${palMap("coldMap", pts.map(p => ({ id: p.id, lat: p.lat, lon: p.lon, r: p.id === "DVS" ? 1.5 : 1, cls: p.id === "DVS" ? "depot" : (p.freeze || p.heat) ? "warn" : p.vax.some(v => v.usable < v.need) ? "red" : "green" })), shown.map(t => ({ a: t.from, b: t.to, cls: "cold" })))}
          <div class="legend"><span><i style="background:var(--red)"></i>Short</span><span><i style="background:var(--green)"></i>OK</span><span><i style="background:var(--violet)"></i>Temperature alarm</span><span><i style="background:var(--navy)"></i>District store</span></div></div>
        <div class="side">
          <div class="card"><h3>💉 Cold-chain sharing plan</h3><div class="hint">Moves only vials with VVM stage 1–2, no freeze alarm and more than 30 days to expiry, nearest point first, within 45 km.</div>
            <button class="btn saffron big" id="coldGo" style="width:100%;justify-content:center">${coldRun ? "✓ Plan ready · " + plan.length + " transfers" : "▶ Plan vaccine transfers"}</button>
            <div class="list" style="margin-top:12px;max-height:230px">${coldRun ? plan.slice(0, 40).map(t => `<div class="row"><span class="dot" style="background:var(--blue)"></span><div class="grow"><div class="t">${VAX[t.key][0]} · ${t.qty} vials (${fmt(t.qty * VAX[t.key][1])} doses)</div><div class="s">${t.from.name} → ${t.to.name} · ${t.km.toFixed(0)} km · expires in ${t.exp} days</div></div></div>`).join("") || '<div class="muted">No transfers needed.</div>' : '<div class="muted" style="font-size:12.5px">Press the button to plan.</div>'}</div></div>
          <div class="card" id="tempCard"></div>
        </div></div>`;
    const tc = () => {
      const p = pts.find(x => x.id === coldSel) || pts.find(x => x.freeze || x.heat) || pts[0];
      const w = 320, hh = 110, y = t => hh - 12 - (t / 12) * (hh - 24), x = i => 14 + i * (w - 28) / 13;
      $("#tempCard", el).innerHTML = `<h3>🌡️ ${p.name}${p.id === "DVS" ? "" : " PHC"} · fridge log</h3><div class="hint">${p.freeze ? "Freeze alarm on day 10: freeze-sensitive vaccines (Penta, Td, fIPV, PCV, Rota) are blocked until a shake test." : p.heat ? "Heat excursion on day 6: VVM checked, vials kept if stage 1–2." : "All 14 days inside the safe 2–8 °C band."} Click any point on the map.</div>
        <svg viewBox="0 0 ${w} ${hh}" width="100%"><rect x="14" y="${y(8)}" width="${w - 28}" height="${y(2) - y(8)}" fill="rgba(47,163,122,.12)"/>
        <text x="${w - 16}" y="${y(8) - 3}" text-anchor="end" style="font-size:9px;fill:var(--muted)">8 °C</text><text x="${w - 16}" y="${y(2) + 10}" text-anchor="end" style="font-size:9px;fill:var(--muted)">2 °C</text>
        <polyline fill="none" stroke="var(--blue)" stroke-width="2" points="${p.temps.map((t, i) => x(i) + "," + y(t)).join(" ")}"/>
        ${p.temps.map((t, i) => `<circle cx="${x(i)}" cy="${y(t)}" r="${t < 2 || t > 8 ? 4 : 2.4}" fill="${t < 2 ? "var(--violet)" : t > 8 ? "var(--red)" : "var(--blue)"}"/>`).join("")}</svg>
        <table class="tbl" style="margin-top:6px"><tr><th>Vaccine</th><th>Usable vials</th><th>Need / month</th><th>VVM</th></tr>${p.vax.map(v => `<tr><td>${v.n}</td><td>${v.usable}${v.blocked ? ` <span class="tag violet">${v.blocked} blocked</span>` : ""}</td><td>${v.need || "–"}</td><td>${v.vvm}</td></tr>`).join("")}</table>`;
    };
    tc();
    $("#coldMap", el).addEventListener("click", e => { const g = e.target.closest("g[data-id]"); if (g) { coldSel = g.dataset.id; tc(); } });
    $("#vaxSel", el).onchange = e => { coldVax = +e.target.value; renderCold(el); };
    $("#coldGo", el).onclick = () => { coldRun = true; renderCold(el); DS.log("District officer", "Cold-chain plan", plan.length + " vaccine transfers, " + fmt(moved) + " doses"); DS.toast("Vaccine plan ready: " + fmt(moved) + " doses shared"); };
  }

  // =====================================================================
  // PHASE 2 · 2. BLOOD BANKS (e-RaktKosh-style data)
  // =====================================================================
  const GROUPS = ["O+", "O−", "A+", "A−", "B+", "B−", "AB+", "AB−"];
  const COMP = { rbc: ["Red cells", 42], plt: ["Platelets", 5], ffp: ["Plasma (FFP)", 365] };
  // who can receive red cells from whom
  const RBC_OK = { "O−": ["O−"], "O+": ["O+", "O−"], "A−": ["A−", "O−"], "A+": ["A+", "A−", "O+", "O−"], "B−": ["B−", "O−"], "B+": ["B+", "B−", "O+", "O−"], "AB−": ["AB−", "A−", "B−", "O−"], "AB+": GROUPS };
  const SHARE = [.37, .06, .22, .02, .25, .02, .05, .01];
  let bloodComp = "rbc", bloodRun = false;
  function bloodData() {
    const R = rng(77);
    const banks = [["Palghar", 1.6], ["Vasai", 2.0], ["Dahanu", 1.2], ["Jawhar", .8], ["Wada", .6], ["Talasari", .45], ["Mokhada", .35]].map(([t, s], bi) => {
      const c = centroid(t); const units = {}; const demand = {};
      for (const k in COMP) { units[k] = []; demand[k] = {}; GROUPS.forEach((g, gi) => {
        const base = s * SHARE[gi] * (k === "rbc" ? 40 : k === "plt" ? 12 : 30);
        const n = Math.round(base * (R() < .4 ? .1 + R() * .35 : .7 + R() * 1.3));
        for (let i = 0; i < n; i++) units[k].push({ g, exp: Math.max(1, Math.round(R() * COMP[k][1])) });
        demand[k][g] = Math.round(base * (k === "plt" ? .85 : .55) * (.6 + R() * .9)); }); }
      return { id: "BB-" + bi, name: "Blood centre · " + t, taluka: t, lat: c.lat + (R() - .5) * .02, lon: c.lon + (R() - .5) * .02, units, demand };
    });
    return banks;
  }
  function renderBlood(el) {
    const banks = bloodData(); const k = bloodComp; const horizon = k === "plt" ? 3 : 7;
    const short = [], spare = [];
    banks.forEach(b => GROUPS.forEach(g => {
      const have = b.units[k].filter(u => u.g === g && u.exp > 1).length, need = b.demand[k][g];
      if (have < need) short.push({ node: b, qty: need - have, key: g });
      const extra = b.units[k].filter(u => u.g === g && u.exp > 1).sort((x, y) => x.exp - y.exp).slice(0, Math.max(0, have - need));
      if (extra.length) spare.push({ node: b, qty: extra.length, key: g, exp: extra[0].exp });
    }));
    const shortUnits = short.reduce((s, x) => s + x.qty, 0);
    // exact group first, then compatible red cells
    const s1 = short.map(x => Object.assign({}, x));
    let plan = greedy(s1, spare, 80, (a, b) => a.key === b.key);
    if (k === "rbc") plan = plan.concat(greedy(s1.filter(x => x.qty > 0), spare, 80, (a, b) => RBC_OK[b.key].includes(a.key) && a.key !== b.key).map(t => Object.assign(t, { compat: true })));
    const covered = plan.reduce((s, t) => s + t.qty, 0);
    const expiring = banks.reduce((s, b) => s + b.units[k].filter(u => u.exp <= (k === "plt" ? 2 : 7)).length, 0);
    const rescued = plan.filter(t => t.exp <= (k === "plt" ? 3 : 10)).reduce((s, t) => s + t.qty, 0);
    const shown = bloodRun ? plan : [];
    const cell = (b, g) => { const have = b.units[k].filter(u => u.g === g && u.exp > 1).length, need = b.demand[k][g]; const r = need ? have / need : 2;
      const bg = r < .6 ? "rgba(229,72,77,.22)" : r < 1 ? "rgba(233,168,0,.2)" : r > 2.5 ? "rgba(110,91,214,.16)" : "rgba(47,163,122,.16)";
      return `<td style="background:${bg};text-align:center;font-weight:600">${have}<span class="muted" style="font-weight:400">/${need}</span></td>`; };
    el.innerHTML = note("Phase 2 · Blood units matched by group, component and expiry across blood centres, in the shape of e-RaktKosh data. Synthetic numbers; centre names are by taluka only.") + `
      <div class="chipset" style="margin-bottom:14px">${Object.entries(COMP).map(([c, v]) => `<button class="chipbtn ${c === k ? "on" : ""}" data-c="${c}">${v[0]} · lasts ${v[1]} days</button>`).join("")}</div>
      <div class="kpis">${kpi("Blood centres", banks.length, "one network for the district", "var(--blue)")}${kpi("Units short (next " + horizon + " days)", fmt(shortUnits), bloodRun ? "↓ " + Math.round(100 * Math.min(1, covered / Math.max(1, shortUnits))) + "% covered by sharing" : "before sharing", "var(--red)")}
      ${kpi("Units expiring soon", fmt(expiring), bloodRun ? fmt(rescued) + " moved to where they are needed" : "", "var(--violet)")}${kpi("Matching rule", k === "rbc" ? "Group + compatible" : "Exact group", k === "rbc" ? "O− only as last resort" : "", "var(--saffron)")}</div>
      <div class="cmd"><div class="card" style="overflow-x:auto"><h3>🩸 Stock vs need by blood group</h3><div class="hint">Each cell: units in stock / units needed. Red short · green fine · violet surplus at risk of expiry.</div>
        <table class="tbl"><tr><th>Centre</th>${GROUPS.map(g => `<th style="text-align:center">${g}</th>`).join("")}</tr>${banks.map(b => `<tr><td style="white-space:nowrap"><b>${b.taluka}</b></td>${GROUPS.map(g => cell(b, g)).join("")}</tr>`).join("")}</table>
        <div style="margin-top:14px">${palMap("bloodMap", banks.map(b => ({ id: b.id, lat: b.lat, lon: b.lon, r: 1.4, cls: short.some(s => s.node === b) ? "red" : "green", label: b.taluka })), shown.map(t => ({ a: t.from, b: t.to, cls: t.compat ? "rescue" : "" })))}</div></div>
        <div class="side"><div class="card"><h3>Sharing plan</h3><div class="hint">Exact group first, nearest centre first, shortest shelf life first. ${k === "rbc" ? "Then compatible groups." : ""}</div>
          <button class="btn saffron big" id="bloodGo" style="width:100%;justify-content:center">${bloodRun ? "✓ " + plan.length + " transfers planned" : "▶ Match blood across centres"}</button>
          <div class="list" style="margin-top:12px;max-height:420px">${bloodRun ? plan.map(t => `<div class="row"><span class="dot" style="background:${t.compat ? "var(--violet)" : "var(--red)"}"></span><div class="grow"><div class="t">${t.qty} × ${t.key} ${COMP[k][0].toLowerCase()}${t.compat ? ` <span class="tag violet">compatible</span>` : ""}</div><div class="s">${t.from.taluka} → ${t.to.taluka} · ${t.km.toFixed(0)} km · oldest unit expires in ${t.exp} d</div></div></div>`).join("") || '<div class="muted">Nothing to move.</div>' : '<div class="muted" style="font-size:12.5px">Press the button to match.</div>'}</div></div></div></div>`;
    $$(".chipbtn", el).forEach(b => b.onclick = () => { bloodComp = b.dataset.c; bloodRun = false; renderBlood(el); });
    $("#bloodGo", el).onclick = () => { bloodRun = true; renderBlood(el); DS.log("District officer", "Blood sharing plan", COMP[k][0] + ": " + covered + " units matched"); DS.toast(covered + " blood units matched"); };
  }

  // =====================================================================
  // PHASE 2 · 3. CLIMATE-AWARE PLANNING (IMD rainfall forecast trigger)
  // =====================================================================
  let rainDay = 12, rainScale = 1;
  function rainData() {
    const R = rng(611); // daily forecast mm per taluka for 25 May … 30 June (37 days)
    const wet = { Mokhada: 1.35, Jawhar: 1.3, Vikramgad: 1.2, Wada: 1.05, Dahanu: 1, Talasari: 1, Palghar: .95, Vasai: .9 };
    return TALUKAS.map(t => ({ t, mm: Array.from({ length: 37 }, (_, d) => { const onset = 9 + R() * 4; const base = d < onset ? R() * 6 : 30 + R() * 55 * (d > 20 ? 1.2 : 1); return Math.round(base * (wet[t] || 1)); }) }));
  }
  function renderClimate(el, ctx) {
    const data = rainData(); const day = rainDay; const date = new Date(2027, 4, 25 + day);
    const ds = date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
    const rows = data.map(r => { const next3 = r.mm.slice(day, day + 3).reduce((a, b) => a + b, 0) * rainScale; const cut = D.phcs.filter(p => p.taluka === r.t && p.cutoff); return { t: r.t, next3: Math.round(next3), cut, mm: r.mm, trig: next3 >= 150 && cut.length }; });
    const trig = rows.filter(r => r.trig); const cuts = trig.reduce((s, r) => s + r.cut.length, 0);
    const W = 640, Hh = 190, bw = W / 37;
    el.innerHTML = note("Phase 2 · DawaSetu reads the IMD district rainfall forecast. When 3-day rain over 150 mm is forecast for a taluka with cut-off centres, it starts the 45-day monsoon pre-positioning plan by itself. Forecast series here are synthetic.") + `
      <div class="card"><div style="display:flex;flex-wrap:wrap;gap:16px;align-items:center"><div style="flex:1;min-width:240px"><h3>🛰️ Forecast for ${ds} 2027</h3><div class="hint" style="margin:0">Drag the date to watch the monsoon arrive.</div></div>
        <label class="muted" style="font-size:12.5px">Date <input type="range" id="rDay" min="0" max="33" value="${day}" style="width:200px;vertical-align:middle"></label>
        <label class="muted" style="font-size:12.5px">Rain intensity <input type="range" id="rScale" min="0.5" max="1.6" step="0.1" value="${rainScale}" style="width:140px;vertical-align:middle"> ${Math.round(rainScale * 100)}%</label></div>
        <svg viewBox="0 0 ${W} ${Hh}" width="100%" style="margin-top:10px">${data[0].mm.map((_, d) => { const v = data.reduce((s, r) => s + r.mm[d], 0) / data.length * rainScale; const hgt = Math.min(Hh - 30, v * 1.6); return `<rect x="${d * bw + 1}" y="${Hh - 20 - hgt}" width="${bw - 2}" height="${hgt}" rx="2" fill="${d >= day && d < day + 3 ? "var(--blue)" : "rgba(44,91,168,.28)"}"/>`; }).join("")}
        <line x1="${day * bw}" x2="${day * bw}" y1="0" y2="${Hh - 20}" stroke="var(--saffron)" stroke-width="2" stroke-dasharray="4 3"/>
        ${[0, 7, 14, 21, 28, 36].map(d => `<text x="${d * bw + 2}" y="${Hh - 5}" style="font-size:10px;fill:var(--muted)">${new Date(2027, 4, 25 + d).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</text>`).join("")}</svg></div>
      <div class="cmd"><div class="card" style="overflow-x:auto"><h3>Taluka trigger check</h3><div class="hint">Rule: next 3 days ≥ 150 mm and the taluka has centres that get cut off.</div>
        <table class="tbl"><tr><th>Taluka</th><th>Next 3 days</th><th>Cut-off centres</th><th>Status</th></tr>${rows.map(r => `<tr><td><b>${r.t}</b></td><td><div style="display:flex;align-items:center;gap:8px"><div style="height:8px;border-radius:4px;background:${r.next3 >= 150 ? "var(--red)" : "var(--blue)"};width:${Math.min(120, r.next3 / 3)}px"></div>${r.next3} mm</div></td><td>${r.cut.length ? r.cut.map(p => p.name).join(", ") : "–"}</td><td>${r.trig ? '<span class="tag red">Pre-position now</span>' : r.next3 >= 150 ? '<span class="tag amber">Heavy rain, no cut-offs</span>' : '<span class="tag green">Watch</span>'}</td></tr>`).join("")}</table></div>
        <div class="side"><div class="card"><h3>${trig.length ? "⚠️ Trigger fired" : "✓ No trigger yet"}</h3><div class="hint">${trig.length ? `${cuts} centres in ${trig.map(r => r.t).join(", ")} need 45 days of stock before the roads close.` : "DawaSetu keeps checking the forecast every morning."}</div>
          ${palMap("rainMap", D.phcs.map(p => ({ id: p.id, lat: p.lat, lon: p.lon, cls: p.cutoff ? (trig.some(r => r.t === p.taluka) ? "red" : "amber") : "green", r: p.cutoff ? 1.2 : .8 })), [])}
          <button class="btn saffron big" id="rGo" style="width:100%;justify-content:center;margin-top:12px" ${trig.length ? "" : "disabled"}>▶ Open the monsoon pre-positioning plan</button></div></div></div>`;
    $("#rDay", el).oninput = e => { rainDay = +e.target.value; renderClimate(el, ctx); };
    $("#rScale", el).onchange = e => { rainScale = +e.target.value; renderClimate(el, ctx); };
    $("#rGo", el).onclick = () => { DS.log("DawaSetu", "Rain trigger", "IMD forecast fired pre-positioning for " + trig.map(r => r.t).join(", ")); DS.set({ scenario: "monsoon", applied: false }); ctx.show("command"); DS.toast("Monsoon plan loaded. Press Rebalance district."); };
  }

  // =====================================================================
  // PHASE 2 · 4. SMARTER FORECASTS (surveillance + calendar signals)
  // =====================================================================
  let sigMed = 5, sigTal = "Talasari", sigOn = { ihip: true, fest: true, mig: true };
  function renderSignals(el) {
    const mi = sigMed, ids = D.phcs.filter(p => p.taluka === sigTal).map(p => p.id);
    const hist = D.months.map((m, k) => ids.reduce((s, id) => s + D.monthly[id][mi][k], 0));
    const last12 = hist.slice(-13, -1); const season = D.meds[mi].season; const lvl = last12.reduce((a, b) => a + b, 0) / 12;
    // next 12 weeks, weekly
    const wk = Array.from({ length: 12 }, (_, w) => { const mon = (11 + Math.floor((w * 7 + 5) / 30)) % 12; return lvl / 4.3 * season[mon] / (season.reduce((a, b) => a + b) / 12); });
    const R = rng(mi * 31 + sigTal.length);
    const ihip = wk.map((_, w) => (mi === 5 || mi === 6) && w >= 3 && w <= 7 ? 1 + .45 * Math.sin((w - 3) / 4 * Math.PI) : mi === 0 || mi === 9 ? (w >= 2 && w <= 5 ? 1.15 : 1) : 1);
    const fest = wk.map((_, w) => w === 9 || w === 10 ? 1.12 : 1);  // fairs and festivals in Feb
    const mig = wk.map(() => ["Mokhada", "Jawhar", "Vikramgad"].includes(sigTal) ? .82 : 1);  // seasonal migration to brick kilns Nov–May
    const actual = wk.map((v, w) => v * ihip[w] * fest[w] * mig[w] * (.95 + R() * .1));
    const smart = wk.map((v, w) => v * (sigOn.ihip ? ihip[w] : 1) * (sigOn.fest ? fest[w] : 1) * (sigOn.mig ? mig[w] : 1));
    const mape = arr => Math.round(1000 * arr.reduce((s, v, w) => s + Math.abs(v - actual[w]) / actual[w], 0) / arr.length) / 10;
    const W = 660, Hh = 230, mx = Math.max(...actual, ...wk, ...smart) * 1.12, X = w => 40 + w * (W - 60) / 11, Y = v => Hh - 30 - v / mx * (Hh - 50);
    const line = (a, c, dash) => `<polyline fill="none" stroke="${c}" stroke-width="2.6" ${dash ? 'stroke-dasharray="6 5"' : ""} points="${a.map((v, w) => X(w) + "," + Y(v)).join(" ")}"/>`;
    el.innerHTML = note("Phase 2 · Adds outside signals to the seasonal forecast: IHIP disease-surveillance case counts, festival and fair calendars, and seasonal migration. 'Actual' here is a simulated future for comparison.") + `
      <div class="card"><div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:6px"><h3 style="flex:1;min-width:200px">🧠 Next 12 weeks · ${D.meds[mi].name} · ${sigTal}</h3>
        <select id="sMed" style="width:auto;max-width:100%">${D.meds.map((m, i) => `<option value="${i}" ${i === mi ? "selected" : ""}>${m.name}</option>`).join("")}</select>
        <select id="sTal" style="width:auto">${TALUKAS.map(t => `<option ${t === sigTal ? "selected" : ""}>${t}</option>`).join("")}</select></div>
        <div class="chipset">${[["ihip", "IHIP outbreak signal"], ["fest", "Festivals & fairs"], ["mig", "Seasonal migration"]].map(([k, l]) => `<button class="chipbtn ${sigOn[k] ? "on" : ""}" data-k="${k}">${sigOn[k] ? "✓ " : ""}${l}</button>`).join("")}</div>
        <svg viewBox="0 0 ${W} ${Hh}" width="100%" style="margin-top:8px">${[0, .25, .5, .75, 1].map(f => `<line x1="40" x2="${W - 20}" y1="${Y(mx * f)}" y2="${Y(mx * f)}" stroke="var(--line)"/><text x="34" y="${Y(mx * f) + 3}" text-anchor="end" style="font-size:9.5px;fill:var(--muted)">${fmt(mx * f)}</text>`).join("")}
          ${line(wk, "var(--faint)", true)}${line(actual, "var(--text)")}${line(smart, "var(--saffron)")}
          ${wk.map((_, w) => `<text x="${X(w)}" y="${Hh - 10}" text-anchor="middle" style="font-size:9.5px;fill:var(--muted)">W${w + 1}</text>`).join("")}</svg>
        <div class="legend" style="position:static;display:inline-flex;margin-top:6px;box-shadow:none"><span><i style="background:var(--faint)"></i>Seasonal only</span><span><i style="background:var(--saffron)"></i>With signals</span><span><i style="background:var(--text)"></i>Actual (simulated)</span></div></div>
      <div class="kpis" style="margin-top:16px">${kpi("Error · seasonal only", mape(wk) + "%", "weekly, this taluka", "var(--faint)")}${kpi("Error · with signals", mape(smart) + "%", mape(smart) < mape(wk) ? "↓ " + (mape(wk) - mape(smart)).toFixed(1) + " points better" : "", "var(--saffron)")}
        ${kpi("Signals used", Object.values(sigOn).filter(Boolean).length + " of 3", "each one can be switched off", "var(--blue)")}${kpi("Why it matters", "Earlier", "outbreak stock moves before the queue forms", "var(--green)")}</div>`;
    $("#sMed", el).onchange = e => { sigMed = +e.target.value; renderSignals(el); };
    $("#sTal", el).onchange = e => { sigTal = e.target.value; renderSignals(el); };
    $$(".chipbtn", el).forEach(b => b.onclick = () => { sigOn[b.dataset.k] = !sigOn[b.dataset.k]; renderSignals(el); });
  }

  // =====================================================================
  // PHASE 3 · 5. JAN AUSHADHI KENDRAS
  // =====================================================================
  function renderJAK(el) {
    const r = DS.result(); const st = DS.state.applied ? r.after : r.before; const R = rng(4242);
    const towns = [["Palghar", 0], ["Boisar", 0], ["Dahanu", 0], ["Vasai", 0], ["Virar", 0], ["Nalasopara", 0], ["Jawhar", 0], ["Wada", 0], ["Talasari", 0], ["Vikramgad", 0]];
    const tal = { Boisar: "Palghar", Virar: "Vasai", Nalasopara: "Vasai" };
    const kendras = towns.map(([t], i) => { const c = centroid(tal[t] || t); return { id: "JAK-" + i, name: "Jan Aushadhi Kendra · " + t, town: t, lat: c.lat + (R() - .5) * .05, lon: c.lon + (R() - .5) * .05, has: D.meds.map(() => R() < .82) }; });
    const gaps = [];
    for (const p of D.phcs) D.meds.forEach((m, i) => { const s = st[p.id][i]; if (s.status === "red" && s.rate > 0) {
      const best = kendras.filter(k => k.has[i]).map(k => ({ k, d: km(k, p) })).sort((a, b) => a.d - b.d)[0];
      const courseUnits = Math.max(1, Math.round(m.upp)); const patients = Math.round(Math.max(0, 14 - s.cover) * s.rate / courseUnits);
      if (best && patients > 0) gaps.push({ p, i, k: best.k, d: best.d, patients, ja: m.govt * 1.6 * courseUnits, pvt: m.retail * courseUnits });
    } });
    const pat = gaps.reduce((s, g) => s + g.patients, 0), saved = gaps.reduce((s, g) => s + g.patients * (g.pvt - g.ja), 0);
    const near = gaps.filter(g => g.d <= 15).length;
    el.innerHTML = note("Phase 3 · When a centre will still run short, DawaSetu sends patients and pharmacists to the nearest Jan Aushadhi Kendra that stocks the generic, instead of a private chemist. Kendra locations and stock are synthetic.") + `
      <div class="kpis">${kpi("Kendras in the network", kendras.length, "generic medicines at fixed low prices", "var(--green)")}${kpi("Patients who can still be served", fmt(pat), DS.state.applied ? "gaps left after sharing" : "before sharing", "var(--saffron)")}
      ${kpi("Saved vs private chemists", DS.rs(saved), "families' money, 14 days", "var(--blue)")}${kpi("Gaps with a Kendra within 15 km", gaps.length ? Math.round(100 * near / gaps.length) + "%" : "–", "", "var(--violet)")}</div>
      <div class="cmd"><div class="card mapcard" style="min-height:440px"><div class="maphead"><span class="crumb">PHCs and Jan Aushadhi Kendras</span></div>
        ${palMap("jakMap", D.phcs.map(p => ({ id: p.id, lat: p.lat, lon: p.lon, cls: gaps.some(g => g.p === p) ? "red" : "green", r: .85 })).concat(kendras.map(k => ({ id: k.id, lat: k.lat, lon: k.lon, cls: "jak", r: 1.35 }))), gaps.slice(0, 60).map(g => ({ a: g.p, b: g.k, cls: "jak" })))}
        <div class="legend"><span><i style="background:var(--red)"></i>PHC with a gap</span><span><i style="background:var(--green)"></i>PHC OK</span><span><i style="background:#0E8F7E;border-radius:2px"></i>Jan Aushadhi Kendra</span></div></div>
        <div class="side"><div class="card"><h3>🏪 Where patients should go</h3><div class="hint">${DS.state.applied ? "Only the gaps left after sharing." : "Tip: press Rebalance district first. Fewer gaps are left for Kendras."}</div>
          <div class="list" style="max-height:470px">${gaps.sort((a, b) => b.patients - a.patients).slice(0, 40).map(g => `<div class="row"><span class="dot" style="background:#0E8F7E"></span><div class="grow"><div class="t">${g.p.name} → ${g.k.town} Kendra · ${g.d.toFixed(0)} km</div><div class="s">${D.meds[g.i].name} · ${g.patients} patients · ₹${g.ja.toFixed(0)} vs ₹${g.pvt.toFixed(0)} at a chemist</div></div></div>`).join("") || '<div class="muted">No gaps left. Every patient is served by a PHC.</div>'}</div></div></div></div>`;
  }

  // =====================================================================
  // PHASE 3 · 6. MAHARASHTRA STATE VIEW
  // =====================================================================
  let stateAfter = false, stateSel = "Palghar";
  function stateData() {
    const R = rng(36); const r = DS.result();
    const palBefore = D.phcs.filter(p => D.meds.some((m, i) => r.before[p.id][i].status === "red")).length / D.phcs.length;
    const palAfter = D.phcs.filter(p => D.meds.some((m, i) => r.after[p.id][i].status === "red")).length / D.phcs.length;
    return G.mhDistricts.map(d => {
      if (d.name === "Palghar") return { name: d.name, geom: d.geom, phcs: 46, before: palBefore, after: palAfter, real: true, pat: r.simBefore.patients, patA: r.simAfter.patients };
      const phcs = d.name.startsWith("Mumbai") ? 0 : Math.round(25 + R() * 75); const b = .45 + R() * .5; const a = b * (.22 + R() * .2);
      return { name: d.name, geom: d.geom, phcs, before: b, after: a, pat: Math.round(phcs * b * (55 + R() * 40)), patA: 0 };
    }).map(x => (x.patA = x.real ? x.patA : Math.round(x.pat * x.after / x.before), x));
  }
  function renderState(el) {
    const ds = stateData(); const all = { type: "MultiPolygon", coordinates: [] };
    ds.forEach(d => d.geom.type === "Polygon" ? all.coordinates.push(d.geom.coordinates) : all.coordinates.push(...d.geom.coordinates));
    const box = DS.bboxOf(all, .03); const v = d => stateAfter ? d.after : d.before;
    const col = x => x < .12 ? "#2FA37A" : x < .25 ? "#9BCB6B" : x < .4 ? "#E9A800" : x < .55 ? "#F08A3C" : "#E5484D";
    const tot = ds.reduce((s, d) => s + d.phcs, 0), patB = ds.reduce((s, d) => s + d.pat, 0), patA = ds.reduce((s, d) => s + d.patA, 0);
    const sel = ds.find(d => d.name === stateSel) || ds[0];
    el.innerHTML = note("Phase 3 · One state view for the National Health Mission. Palghar uses the live plan from this demo; the other 35 districts are synthetic until their e-Aushadhi data is connected.") + `
      <div class="kpis">${kpi("Districts", "36", "Maharashtra", "var(--blue)")}${kpi("Rural health centres covered", fmt(tot), "Mumbai uses urban centres", "var(--green)")}
      ${kpi("Patients turned away · 14 days", fmt(stateAfter ? patA : patB), stateAfter ? "↓ " + Math.round(100 * (1 - patA / patB)) + "% with DawaSetu" : "today, without DawaSetu", "var(--saffron)")}${kpi("Statewide roll-out", "2028", "after the Palghar pilot", "var(--violet)")}</div>
      <div class="cmd"><div class="card mapcard" style="min-height:500px"><div class="maphead"><span class="crumb">India › <b>Maharashtra</b></span><span style="flex:1"></span>
        <div class="seg"><button class="${stateAfter ? "" : "on"}" data-a="0">Today</button><button class="${stateAfter ? "on" : ""}" data-a="1">With DawaSetu</button></div></div>
        <svg class="map" id="stMap" viewBox="${box.join(" ")}" preserveAspectRatio="xMidYMid meet" style="min-height:500px">${ds.map(d => `<path data-n="${d.name}" d="${DS.pathOf(d.geom)}" fill="${col(v(d))}" stroke="${d.name === stateSel ? "var(--navy)" : "#fff"}" stroke-width="${d.name === stateSel ? 2.4 : .8}" vector-effect="non-scaling-stroke" style="cursor:pointer;transition:fill .6s"><title>${d.name}</title></path>`).join("")}</svg>
        <div class="legend"><span><i style="background:#2FA37A"></i>&lt;12%</span><span><i style="background:#9BCB6B"></i>&lt;25%</span><span><i style="background:#E9A800"></i>&lt;40%</span><span><i style="background:#F08A3C"></i>&lt;55%</span><span><i style="background:#E5484D"></i>55%+ centres short</span></div></div>
        <div class="side"><div class="card"><h3>📍 ${sel.name}${sel.real ? ' <span class="tag green">live demo data</span>' : ' <span class="tag saffron">synthetic</span>'}</h3><div class="hint">Click any district on the map.</div>
          <div class="ba"><div class="x"><div class="l">Centres short today</div><div class="v" style="color:var(--red)">${Math.round(sel.before * 100)}%</div></div><div class="arrow">→</div><div class="x"><div class="l">With DawaSetu</div><div class="v" style="color:var(--green)">${Math.round(sel.after * 100)}%</div></div></div>
          <table class="tbl" style="margin-top:10px"><tr><td>Health centres</td><td><b>${sel.phcs || "Urban network"}</b></td></tr><tr><td>Patients turned away · 14 days</td><td><b>${fmt(sel.pat)} → ${fmt(sel.patA)}</b></td></tr></table></div>
          <div class="card"><h3>Worst districts today</h3><div class="list" style="max-height:260px">${ds.filter(d => d.phcs).sort((a, b) => b.before - a.before).slice(0, 8).map(d => `<div class="row" data-n="${d.name}" style="cursor:pointer"><span class="dot" style="background:${col(d.before)}"></span><div class="grow"><div class="t">${d.name}</div><div class="s">${Math.round(d.before * 100)}% short → ${Math.round(d.after * 100)}%</div></div></div>`).join("")}</div></div></div></div>`;
    $$(".seg button", el).forEach(b => b.onclick = () => { stateAfter = b.dataset.a === "1"; renderState(el); });
    $("#stMap", el).addEventListener("click", e => { const p = e.target.closest("path[data-n]"); if (p) { stateSel = p.dataset.n; renderState(el); } });
    $$(".row[data-n]", el).forEach(r => r.onclick = () => { stateSel = r.dataset.n; renderState(el); });
  }

  window.DSPhase = {
    nav: [["cold", "Vaccines & cold chain", "💉"], ["blood", "Blood banks", "🩸"], ["climate", "Rain-triggered planning", "🛰️"], ["signals", "Smarter forecasts", "🧠"], ["jak", "Jan Aushadhi Kendras", "🏪"], ["state", "Maharashtra view", "🗺️"]],
    titles: { cold: ["Vaccines & cold chain", "Phase 2 · Share vaccine vials between cold-chain points, safely"],
      blood: ["Blood banks", "Phase 2 · Match units by group and expiry across blood centres"],
      climate: ["Rain-triggered planning", "Phase 2 · IMD forecasts start monsoon pre-positioning automatically"],
      signals: ["Smarter forecasts", "Phase 2 · Disease-surveillance, festival and migration signals"],
      jak: ["Jan Aushadhi Kendras", "Phase 3 · Send patients to low-cost generics, not private chemists"],
      state: ["Maharashtra view", "Phase 3 · One live view for 36 districts"] },
    render(v, el, ctx) { ({ cold: renderCold, blood: renderBlood, climate: renderClimate, signals: renderSignals, jak: renderJAK, state: renderState })[v](el, ctx); },
  };
})();
