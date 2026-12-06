/* Nuvassa · District Command Centre (laptop view) */
(function () {
  "use strict";
  const { D, G } = DS;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const h = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const ic = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const I = {
    command: ic('<path d="M3 12h4l3-8 4 16 3-8h4"/>'),
    centres: ic('<path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M10 13h4M12 11v4"/>'),
    logistics: ic('<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>'),
    sim: ic('<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>'),
    impact: ic('<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/>'),
    integ: ic('<path d="M9 7H6a3 3 0 0 0 0 6h3M15 7h3a3 3 0 0 1 0 6h-3M8 10h8"/><path d="M12 17v4"/>'),
    future: ic('<path d="M12 2l2.5 6.5L21 9l-5 4.5L17.5 21 12 17l-5.5 4L8 13.5 3 9l6.5-.5z"/>'),
    method: ic('<circle cx="12" cy="12" r="9"/><path d="M12 8v4l3 2"/>'),
    moon: ic('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
    sun: ic('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    phone: ic('<rect x="7" y="2" width="10" height="20" rx="3"/><path d="M11 18h2"/>'),
    globe: ic('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
    play: ic('<path d="M6 4l14 8-14 8z"/>'),
    reset: ic('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
    download: ic('<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>'),
    x: ic('<path d="M6 6l12 12M18 6L6 18"/>'),
  };
  const NAV = [
    ["grp", "Operate"], ["command", "Command centre", I.command], ["centres", "Health centres", I.centres],
    ["logistics", "Routes & orders", I.logistics], ["sim", "What-if simulator", I.sim],
    ["grp", "Prove"], ["impact", "Impact & ROI", I.impact], ["integ", "Integrations & audit", I.integ],
    ["grp", "Grow"], ["future", "Future scope", I.future], ["method", "How it works", I.method],
  ];
  const PH = window.DSPhase;
  if (PH) { NAV.splice(NAV.length - 2, 0, ["grp", "Phase 2 · 3 preview"], ...PH.nav.map(n => [n[0], n[1], `<span class="emo">${n[2]}</span>`])); }
  const TITLES = { command: ["Command centre", "Palghar district · 46 primary health centres · 12 essential medicines"],
    centres: ["Health centres", "Every centre, every medicine: days of stock left"],
    logistics: ["Routes & purchase orders", "One van run picks up and drops off many medicines"],
    sim: ["What-if simulator", "Change the rules or add an outbreak. The plan updates live"],
    impact: ["Impact & ROI", "What Nuvassa saves patients, the district and the state"],
    integ: ["Integrations & audit trail", "How Nuvassa plugs into government systems"],
    future: ["Future scope", "One engine for every essential supply chain in public health"],
    method: ["How it works", "Data, forecasting, optimisation and the team"] };
  if (PH) Object.assign(TITLES, PH.titles);
  let view = "command";
  const ROUTE_COLORS = ["#2C5BA8", "#F4A340", "#2FA37A", "#6E5BD6", "#E5484D", "#0EA5B7", "#B45309", "#DB2777", "#65A30D", "#7C3AED"];

  // ================= shell =================
  function shell() {
    const root = $("#root");
    root.innerHTML = `
    <div id="splash">
      <div class="syn">Demo · synthetic stock data</div>
      <img class="mark" src="icons/logo-mark-light.svg" alt="">
      <h1><span class="nvlogo">n<span class="nvcap"><i></i><i></i></span>vassa</span></h1><div class="dev">नुवासा</div>
      <div class="tag">No patient turned away while medicine sits next door.</div>
      <div class="tag2">पास में दवा हो, तो कोई मरीज़ खाली हाथ न लौटे।</div>
      <button class="go" id="enter">Enter command centre →</button>
      <div class="credits">Founder and CEO: ${DS_CONFIG.team.lead} · Co-founders: · ${DS_CONFIG.team.members.join(" · ")}<br>${DS_CONFIG.team.institute} · Buildathon 2026</div>
    </div>
    <div class="shell">
      <aside class="rail">
        <div class="brand"><img src="icons/logo-mark-light.svg" alt=""><div><div class="w"><span class="nvlogo">n<span class="nvcap"><i></i><i></i></span>vassa</span></div><div class="s">District command</div></div></div>
        ${NAV.map(n => n[0] === "grp" ? `<div class="grp">${n[1]}</div>` : `<button class="nav" data-v="${n[0]}">${n[2]}<span>${n[1]}</span>${n[0] === "command" ? '<span class="pill" id="navRed"></span>' : ""}</button>`).join("")}
        <div class="foot">All stock, usage and expiry figures are synthetic. PHC names are real (Palghar, Maharashtra).<br>© ${new Date().getFullYear()} Nuvassa · ${DS_CONFIG.team.institute}</div>
      </aside>
      <section class="main">
        <header class="top">
          <button class="iconbtn menuBtn" id="menuBtn" title="Menu">${ic('<path d="M4 7h16M4 12h16M4 17h16"/>')}</button>
          <div class="ttl"><h2 id="vt"></h2><div class="sub" id="vs"></div></div>
          <div class="sp"></div>
          <span class="chip syn">● Synthetic demo data</span>
          <span class="chip" id="scChip"></span>
          <button class="iconbtn" id="qrBtn" title="Open on your phone">${I.phone}</button>
          <button class="iconbtn" id="themeBtn" title="Light / dark">${DS.state.theme === "dark" ? I.sun : I.moon}</button>
        </header>
        <div class="content">
          ${NAV.filter(n => n[0] !== "grp").map(n => `<div class="view" id="v-${n[0]}"></div>`).join("")}
        </div>
      </section>
    </div>
    <div class="scrim" id="scrim"></div><div class="navscrim" id="navScrim"></div>
    <aside class="drawer" id="drawer"><div class="hd"><div id="dTitle" style="flex:1"></div><button class="iconbtn" id="dClose">${I.x}</button></div><div class="bd" id="dBody"></div></aside>`;
    $("#enter").onclick = () => { $("#splash").classList.add("gone"); setTimeout(() => introZoom(), 300); };
    if (sessionStorage.getItem("ds-entered")) { $("#splash").classList.add("gone"); }
    $("#enter").addEventListener("click", () => sessionStorage.setItem("ds-entered", 1));
    $$(".nav").forEach(b => b.onclick = () => show(b.dataset.v));
    const rail = $(".rail"); $("#menuBtn").onclick = () => { rail.classList.add("open"); $("#navScrim").classList.add("on"); };
    $("#navScrim").onclick = () => { rail.classList.remove("open"); $("#navScrim").classList.remove("on"); };
    $("#themeBtn").onclick = () => { const t = DS.state.theme === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = t; DS.set({ theme: t }); $("#themeBtn").innerHTML = t === "dark" ? I.sun : I.moon; };
    $("#qrBtn").onclick = showQR;
    $("#scrim").onclick = $("#dClose").onclick = closeDrawer;
    DS.on(why => { if (why === "remote" || why === "set" || why === "audit") render(view, why); });
    window.DSAsk && DSAsk.mount(document.body, "desk");
  }
  function show(v) {
    view = v;
    $(".rail").classList.remove("open"); $("#navScrim").classList.remove("on");
    $(".content").scrollTop = 0;
    $$(".nav").forEach(b => b.classList.toggle("on", b.dataset.v === v));
    $$(".view").forEach(x => x.classList.toggle("on", x.id === "v-" + v));
    $("#vt").textContent = TITLES[v][0]; $("#vs").textContent = TITLES[v][1];
    render(v, "show");
  }
  function render(v, why) {
    const sc = DS.scenario();
    $("#scChip").textContent = sc.icon + " " + sc.title;
    const r = DS.result();
    const reds = new Set(); for (const p of D.phcs) if (D.meds.some((m, i) => (DS.state.applied ? r.after : r.before)[p.id][i].status === "red")) reds.add(p.id);
    $("#navRed").textContent = reds.size || ""; $("#navRed").style.display = reds.size ? "" : "none";
    if (PH && PH.titles[v]) { if (why === "audit") return; return PH.render(v, $("#v-" + v), { show }); }
    ({ command: renderCommand, centres: renderCentres, logistics: renderLogistics, sim: renderSim, impact: renderImpact, integ: renderInteg, future: renderFuture, method: renderMethod })[v](why);
  }

  // ================= helpers =================
  function worst(st, pid, medFilter) {
    const idx = medFilter >= 0 ? [medFilter] : D.meds.map((m, i) => i);
    const ss = idx.map(i => st[pid][i].status);
    return ss.includes("red") ? "red" : ss.includes("amber") ? "amber" : "green";
  }
  function countStatus(st, s, medFilter) { return D.phcs.filter(p => worst(st, p.id, medFilter) === s).length; }
  function pairCount(st, s) { let n = 0; for (const p of D.phcs) D.meds.forEach((m, i) => { if (st[p.id][i].status === s) n++; }); return n; }
  const medName = i => D.meds[i].name;
  const pname = id => id === "DDS" ? "District Drug Store" : DS.phc(id).name;

  // ================= map component =================
  function mapSVG(id) {
    const all = { type: "MultiPolygon", coordinates: [] };
    G.states.forEach(s => { if (s.geom.type === "Polygon") all.coordinates.push(s.geom.coordinates); else all.coordinates.push(...s.geom.coordinates); });
    const india = DS.bboxOf(all, .02);
    return `<svg class="map" id="${id}" viewBox="${india.join(" ")}" preserveAspectRatio="xMidYMid meet">
      <defs><marker id="${id}-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#F4A340"/></marker></defs>
      <g class="lyr-states">${G.states.map(s => `<path class="state ${s.name === "Maharashtra" ? "mh" : ""}" d="${DS.pathOf(s.geom)}"><title>${s.name}</title></path>`).join("")}</g>
      <g class="lyr-dist">${G.mhDistricts.map(d => `<path class="dist" d="${DS.pathOf(d.geom)}"/>`).join("")}</g>
      <path class="pal" d="${DS.pathOf(G.palghar)}"/>
      <g class="lyr-pin"></g><g class="lyr-cut"></g><g class="lyr-routes"></g><g class="lyr-arcs"></g><g class="lyr-phc"></g><g class="lyr-lbl"></g>
    </svg>`;
  }
  const palBox = () => DS.bboxOf(G.palghar, .06);
  function drawPHCs(svg, st, opts) {
    opts = opts || {};
    const g = $(".lyr-phc", svg); const box = palBox(); const r = box[2] / 95;
    g.innerHTML = D.phcs.map(p => {
      const [x, y] = DS.proj(p.lon, p.lat); const s = worst(st, p.id, opts.med);
      return `<g data-id="${p.id}">${s === "red" && opts.rings ? `<circle class="ring" cx="${x}" cy="${y}" r="${r}" style="transform-origin:${x}px ${y}px"/>` : ""}
        <circle class="phc ${s} ${opts.sel === p.id ? "sel" : ""}" cx="${x}" cy="${y}" r="${r}"/></g>`;
    }).join("");
    const [dx, dy] = DS.proj(DSEngine.DEPOT.lon, DSEngine.DEPOT.lat);
    g.insertAdjacentHTML("beforeend", `<rect class="depot" x="${dx - r}" y="${dy - r}" width="${r * 2}" height="${r * 2}" rx="${r * .3}"><title>District Drug Store</title></rect>`);
    const lbl = $(".lyr-lbl", svg);
    const T = { Dahanu: [19.99, 72.86], Talasari: [20.17, 72.98], Jawhar: [19.93, 73.17], Mokhada: [19.98, 73.40], Vikramgad: [19.81, 73.0], Wada: [19.60, 73.20], Palghar: [19.69, 72.86], Vasai: [19.38, 72.95] };
    lbl.innerHTML = Object.entries(T).map(([n, [la, lo]]) => { const [x, y] = DS.proj(lo, la); return `<text x="${x}" y="${y}" style="font-size:${(r * 2.1).toFixed(3)}px;letter-spacing:.08em" text-anchor="middle" opacity=".55">${n.toUpperCase()}</text>`; }).join("");
  }
  function tipify(svg, holder, text) {
    let tip = $(".maptip", holder); if (!tip) { tip = h('<div class="maptip"></div>'); holder.appendChild(tip); }
    svg.addEventListener("mousemove", e => {
      const g = e.target.closest("g[data-id]");
      if (!g) { tip.style.opacity = 0; return; }
      tip.innerHTML = text(g.dataset.id); tip.style.opacity = 1;
      const b = holder.getBoundingClientRect(); tip.style.left = (e.clientX - b.left + 14) + "px"; tip.style.top = (e.clientY - b.top + 14) + "px";
    });
    svg.addEventListener("mouseleave", () => tip.style.opacity = 0);
  }
  async function zoomTo(svg, level) {
    if (level === "india") {
      $(".lyr-phc", svg).style.opacity = 0; $(".lyr-lbl", svg).style.opacity = 0;
      const all = { type: "MultiPolygon", coordinates: [] }; G.states.forEach(s => s.geom.type === "Polygon" ? all.coordinates.push(s.geom.coordinates) : all.coordinates.push(...s.geom.coordinates));
      const [px, py] = DS.proj(72.95, 19.75);
      $(".lyr-pin", svg).innerHTML = `<circle class="pulse" cx="${px}" cy="${py}" r="3"/><circle class="pin" cx="${px}" cy="${py}" r="2.2"/>`;
      await DS.animateViewBox(svg, DS.bboxOf(all, .02), 1100);
    } else {
      const pin = $(".lyr-pin", svg); pin.style.transition = "opacity .5s"; pin.style.opacity = 0;
      await DS.animateViewBox(svg, DS.bboxOf(G.states.find(s => s.name === "Maharashtra").geom, .05), 1100);
      pin.innerHTML = ""; pin.style.opacity = 1;
      await DS.animateViewBox(svg, palBox(), 1300);
      $(".lyr-phc", svg).style.transition = "opacity .6s"; $(".lyr-lbl", svg).style.transition = "opacity .6s";
      $(".lyr-phc", svg).style.opacity = 1; $(".lyr-lbl", svg).style.opacity = 1;
    }
  }
  function drawArcs(svg, transfers, animate, highlight) {
    const g = $(".lyr-arcs", svg);
    const top = transfers.slice().sort((a, b) => b.qty * D.meds[b.med].govt - a.qty * D.meds[a.med].govt);
    const pairs = {}; for (const t of top) { const k = t.from + ">" + t.to; if (!pairs[k]) pairs[k] = t; }
    const list = Object.values(pairs).slice(0, 90);
    g.innerHTML = list.map((t, i) => `<path class="arc ${t.rescue ? "rescue" : ""}" data-k="${t.from}>${t.to}" d="${DS.arcPath(DS.phc(t.from), DS.phc(t.to), .22)}" ${highlight && highlight !== t.from + ">" + t.to ? 'opacity=".12"' : ""}/>`).join("");
    if (animate) $$("path", g).forEach((p, i) => {
      const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
      p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 700, delay: i * 18, fill: "forwards", easing: "cubic-bezier(.2,.8,.2,1)" });
    });
  }
  function drawCutoff(svg, on) {
    const g = $(".lyr-cut", svg); if (!on) { g.innerHTML = ""; return; }
    const r = palBox()[2] / 34;
    g.innerHTML = D.phcs.filter(p => p.cutoff).map(p => { const [x, y] = DS.proj(p.lon, p.lat); return `<circle class="cut" cx="${x}" cy="${y}" r="${r}"/>`; }).join("");
  }

  // ================= COMMAND =================
  let cmdBuilt = false, medFilter = -1, selPair = null;
  function renderCommand(why) {
    const el = $("#v-command"); const r = DS.result(); const sc = DS.scenario(); const applied = DS.state.applied;
    if (!cmdBuilt) {
      el.innerHTML = `
      <div class="scen" id="scen"></div>
      <div class="kpis" style="margin-top:16px" id="kpis"></div>
      <div class="cmd">
        <div class="card mapcard" id="mapHold">
          <div class="maphead"><span class="crumb" id="crumb"></span><span style="flex:1"></span>
            <select id="medSel" style="width:auto;box-shadow:var(--shadow)"><option value="-1">All medicines</option>${D.meds.map((m, i) => `<option value="${i}">${m.name}</option>`).join("")}</select>
            <button class="btn ghost" id="indiaBtn" style="box-shadow:var(--shadow)">${I.globe} India view</button></div>
          ${mapSVG("cmap")}
          <div class="legend"><span><i style="background:var(--red)"></i>Runs out &lt; 14 days</span><span><i style="background:var(--amber)"></i>&lt; 21 days</span><span><i style="background:var(--green)"></i>Safe</span><span><i style="background:var(--saffron);border-radius:2px;height:3px;width:14px"></i>Transfer</span><span><i style="background:var(--violet);border-radius:2px;height:3px;width:14px"></i>Expiry rescue</span></div>
        </div>
        <div class="side">
          <div class="card rebal" id="rebal"></div>
          <div class="card"><h3>Transfer plan</h3><div class="hint" id="tHint"></div><div class="list" id="tList"></div></div>
        </div>
      </div>`;
      cmdBuilt = true;
      const svg = $("#cmap");
      drawPHCs(svg, r.before, { med: medFilter, rings: true });
      $(".lyr-phc", svg).style.opacity = 0; $(".lyr-lbl", svg).style.opacity = 0;
      tipify(svg, $("#mapHold"), id => {
        const p = DS.phc(id), rr = DS.result(), st = DS.state.applied ? rr.after : rr.before;
        const reds = D.meds.map((m, i) => [m.name, st[id][i]]).filter(x => x[1].status !== "green").sort((a, b) => a[1].cover - b[1].cover).slice(0, 3);
        return `<b>PHC ${p.name}</b>${p.taluka} taluka · pop. ${DS.fmt(p.pop)}${p.cutoff ? " · monsoon cut-off" : ""}<br>${reds.length ? reds.map(([n, s]) => `${n}: <b style="display:inline;color:${s.status === "red" ? "#ff9b9e" : "#ffd27a"}">${Math.max(0, s.cover).toFixed(0)} days</b>`).join("<br>") : "All medicines safe"}`;
      });
      svg.addEventListener("click", e => { const g = e.target.closest("g[data-id]"); if (g) openCentre(g.dataset.id); });
      $("#medSel").onchange = e => { medFilter = +e.target.value; renderCommand("med"); };
      $("#indiaBtn").onclick = async () => { $("#crumb").innerHTML = "India"; await zoomTo(svg, "india"); setTimeout(async () => { await zoomTo(svg, "palghar"); crumb(); }, 900); };
      if ($("#splash").classList.contains("gone")) introZoom(true);
    }
    // scenarios
    $("#scen").innerHTML = DS.scenarios().map(s => `<button class="sc ${s.id === DS.state.scenario ? "on" : ""}" data-s="${s.id}"><div class="e">${s.icon}</div><div class="t">${s.title}</div><div class="s">${s.story}</div></button>`).join("");
    $$("#scen .sc").forEach(b => b.onclick = () => { DS.set({ scenario: b.dataset.s, applied: false }); DS.log("District officer", "Scenario selected", b.querySelector(".t").textContent); });
    // KPIs
    const st = applied ? r.after : r.before;
    const sim = applied ? r.simAfter : r.simBefore;
    const k = [
      ["Centres with a medicine running out", countStatus(st, "red", medFilter), countStatus(r.before, "red", medFilter), "var(--red)", ""],
      ["Patients who'd be turned away · next 14 days", sim.patients, r.simBefore.patients, "var(--saffron)", ""],
      ["Patients' out-of-pocket spend at private chemists", sim.oop, r.simBefore.oop, "var(--blue)", "rs"],
      ["Medicine set to expire unused", applied ? r.wasteAfter : r.wasteBefore, r.wasteBefore, "var(--violet)", "rs"],
    ];
    $("#kpis").innerHTML = k.map((x, i) => `<div class="kpi"><div class="bar" style="background:${x[3]}"></div><div class="l">${x[0]}</div><div class="v num" id="k${i}">0</div><div class="d ${applied ? "good" : ""}">${applied ? "↓ " + Math.round(100 * (1 - x[1] / Math.max(1, x[2]))) + "% after Nuvassa" : "Before Nuvassa"}</div></div>`).join("");
    k.forEach((x, i) => DS.countTo($("#k" + i), x[1], 900, x[4] === "rs" ? DS.rs : DS.fmt));
    // map
    const svg = $("#cmap");
    drawPHCs(svg, st, { med: medFilter, rings: !applied, sel: null });
    drawCutoff(svg, sc.monsoon);
    drawArcs(svg, applied ? r.transfers.filter(t => medFilter < 0 || t.med === medFilter) : [], why === "apply", selPair);
    crumb();
    // rebalance panel
    const reb = $("#rebal");
    const report = (DS.state.reports || []).length ? `<div class="row" style="border-color:rgba(229,72,77,.4)"><span class="dot" style="background:var(--red)"></span><div class="grow"><div class="t">ASHA report received</div><div class="s">${DS.state.reports.map(x => x.symptom + " · " + x.taluka + " (" + x.cases + " cases)").join("; ")}</div></div><button class="btn ghost" id="clrRep">Clear</button></div>` : "";
    if (!applied) {
      reb.innerHTML = `<h3>${sc.icon} ${sc.title}</h3><div class="hint">${sc.story}</div>${report}
        <div class="ba"><div class="x"><div class="l">Medicine × centre pairs at risk</div><div class="v num" style="color:var(--red)">${pairCount(r.before, "red")}</div></div><div class="arrow">→</div><div class="x"><div class="l">After sharing</div><div class="v num faint">?</div></div></div>
        <button class="btn saffron big" id="goBtn">${I.play} Rebalance district</button>
        <div class="faint" style="font-size:12px">Uses only stock already in the district. New purchases are suggested only for what sharing can't cover.</div>`;
      $("#goBtn").onclick = apply;
    } else {
      const nearExp = r.transfers.filter(t => t.rescue).length;
      reb.innerHTML = `<h3>✅ Plan ready · ${r.transfers.length} transfers</h3><div class="hint">${sc.story}</div>${report}
        <div class="ba"><div class="x"><div class="l">Pairs at risk</div><div class="v num" style="color:var(--red)">${pairCount(r.before, "red")}</div></div><div class="arrow">→</div><div class="x"><div class="l">After sharing</div><div class="v num" style="color:var(--green)">${pairCount(r.after, "red")}</div></div></div>
        <div class="three" style="grid-template-columns:repeat(3,1fr);gap:8px">
          <div class="kpi" style="padding:10px"><div class="l">Patients served</div><div class="v num" style="font-size:20px;color:var(--green)">+${DS.fmt(r.simBefore.patients - r.simAfter.patients)}</div></div>
          <div class="kpi" style="padding:10px"><div class="l">Van km saved</div><div class="v num" style="font-size:20px">${DS.fmt(r.routes.kmSaved)}</div></div>
          <div class="kpi" style="padding:10px"><div class="l">To purchase</div><div class="v num" style="font-size:20px">${DS.rs(r.orderValue)}</div></div></div>
        <div style="display:flex;gap:8px"><button class="btn primary" id="dispBtn">Send to pharmacists</button><button class="btn ghost" id="undoBtn">${I.reset} Reset</button></div>
        <div class="faint" style="font-size:12px">${nearExp ? nearExp + " expiry-rescue moves included. " : ""}Simulated over 14 days with forecast demand.</div>`;
      $("#undoBtn").onclick = () => { DS.set({ applied: false, confirmed: {}, dispatched: {} }); };
      $("#dispBtn").onclick = () => { DS.toast("Transfer orders sent to " + new Set(r.transfers.flatMap(t => [t.from, t.to])).size + " pharmacists (app, SMS fallback)", "📲"); DS.log("District officer", "Transfer orders sent", r.transfers.length + " transfers"); };
    }
    const cr = $("#clrRep"); if (cr) cr.onclick = () => DS.set({ reports: [] });
    // transfer list
    const tl = applied ? r.transfers.slice().sort((a, b) => (b.qty * D.meds[b.med].retail) - (a.qty * D.meds[a.med].retail)) : [];
    $("#tHint").textContent = applied ? `Nearest donor first · donors keep ${r.prm.horizon + r.prm.safety + r.prm.donorKeep} days for themselves · first-expiry-first-out` : "Press Rebalance to build the plan.";
    $("#tList").innerHTML = applied ? tl.slice(0, 60).map(t => {
      const k = DS.tkey(t), c = DS.state.confirmed[k], d = DS.state.dispatched[k];
      return `<div class="row" data-k="${t.from}>${t.to}" style="cursor:pointer"><span class="dot" style="background:${t.rescue ? "var(--violet)" : "var(--saffron)"}"></span>
      <div class="grow"><div class="t">${DS.fmt(t.qty)} × ${medName(t.med)}</div><div class="s">${pname(t.from)} → ${pname(t.to)} · ${t.km} km</div></div>
      ${t.rescue ? '<span class="tag violet">Expiry rescue</span>' : t.nearExpiry ? '<span class="tag saffron">Use first</span>' : ""}
      ${c ? '<span class="tag green">Received</span>' : d ? '<span class="tag blue">On the way</span>' : ""}</div>`;
    }).join("") : `<div class="faint" style="padding:30px;text-align:center">No transfers yet</div>`;
    $$("#tList .row").forEach(rw => rw.onclick = () => { selPair = selPair === rw.dataset.k ? null : rw.dataset.k; drawArcs($("#cmap"), r.transfers, false, selPair); });
  }
  function crumb() { const c = $("#crumb"); if (c) c.innerHTML = `<a id="cIndia">India</a> › Maharashtra › <b>Palghar</b>`; const a = $("#cIndia"); if (a) a.onclick = () => $("#indiaBtn").click(); }
  let introDone = false;
  async function introZoom(force) {
    if (introDone || !cmdBuilt) return; introDone = true;
    const svg = $("#cmap");
    await zoomTo(svg, "india"); await new Promise(r => setTimeout(r, 500)); await zoomTo(svg, "palghar"); crumb();
  }
  function apply() {
    DS.set({ applied: true }, "apply");
    DS.log("District officer", "Rebalance plan generated", DS.result().transfers.length + " transfers · " + DS.scenario().title);
    renderCommand("apply");
    DS.toast("Plan ready: " + DS.result().transfers.length + " transfers, " + DS.fmt(DS.result().simBefore.patients - DS.result().simAfter.patients) + " more patients served", "✨");
  }

  // ================= CENTRES =================
  function renderCentres() {
    const el = $("#v-centres"); const r = DS.result(); const applied = DS.state.applied; const st = applied ? r.after : r.before;
    const rows = D.phcs.map(p => {
      const meds = D.meds.map((m, i) => st[p.id][i]);
      const reds = meds.filter(x => x.status === "red").length, ambers = meds.filter(x => x.status === "amber").length;
      const minI = meds.reduce((a, x, i) => x.cover < meds[a].cover ? i : a, 0);
      return { p, reds, ambers, minI, min: meds[minI].cover, pts: Math.round(((applied ? r.simAfter : r.simBefore).perPhc[p.id] || 0)), w: worst(st, p.id, -1) };
    }).sort((a, b) => b.reds - a.reds || a.min - b.min);
    el.innerHTML = `<div class="card" style="padding:0;overflow:hidden">
      <div style="padding:16px 18px;display:flex;gap:10px;align-items:center"><h3 style="margin:0;flex:1">${applied ? "After Nuvassa plan" : "Today, before any transfers"} · ${D.phcs.length} PHCs</h3>
      <span class="tag red">${rows.filter(x => x.w === "red").length} red</span><span class="tag amber">${rows.filter(x => x.w === "amber").length} amber</span><span class="tag green">${rows.filter(x => x.w === "green").length} safe</span></div>
      <div style="max-height:calc(100vh - 220px);overflow:auto"><table class="tbl"><thead><tr><th>PHC</th><th>Taluka</th><th>Status</th><th>Lowest medicine</th><th>Days left</th><th>12 medicines (days of stock)</th><th>Patients at risk</th><th></th></tr></thead><tbody>
      ${rows.map(x => `<tr class="click" data-id="${x.p.id}"><td><b>${x.p.name}</b></td><td>${x.p.taluka}</td><td><span class="tag ${x.w}">${x.w === "red" ? x.reds + " running out" : x.w === "amber" ? "Watch" : "Safe"}</span></td>
        <td>${medName(x.minI)}</td><td class="num">${Math.max(0, x.min).toFixed(0)}</td>
        <td>${D.meds.map((m, i) => { const s = st[x.p.id][i]; return `<span class="heat" title="${m.name}: ${Math.max(0, s.cover).toFixed(0)} days" style="background:${s.status === "red" ? "var(--red)" : s.status === "amber" ? "var(--amber)" : "var(--green)"};opacity:${s.status === "green" ? .35 + Math.min(.5, s.cover / 200) : 1}"></span>`; }).join("")}</td>
        <td class="num">${x.pts}</td><td>${x.p.cutoff ? '<span class="tag blue">🌧 cut-off</span>' : ""}</td></tr>`).join("")}
      </tbody></table></div></div>`;
    $$("tr.click", el).forEach(tr => tr.onclick = () => openCentre(tr.dataset.id));
  }
  function lineChart(series, fc, labels, w, hgt) {
    const all = series.concat(fc.map(x => x[1])); const max = Math.max(...all) * 1.15 || 1;
    const n = series.length + fc.length; const X = i => 36 + i * (w - 50) / (n - 1), Y = v => hgt - 24 - v / max * (hgt - 40);
    const hp = series.map((v, i) => (i ? "L" : "M") + X(i) + " " + Y(v)).join("");
    const fp = "M" + X(series.length - 1) + " " + Y(series[series.length - 1]) + fc.map((v, i) => "L" + X(series.length + i) + " " + Y(v[1])).join("");
    const ticks = [0, .5, 1].map(t => max / 1.15 * t);
    return `<svg class="chart" viewBox="0 0 ${w} ${hgt}" width="100%"><defs><linearGradient id="gArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2C5BA8" stop-opacity=".22"/><stop offset="1" stop-color="#2C5BA8" stop-opacity="0"/></linearGradient></defs>
      <g class="grid">${ticks.map(t => `<line x1="36" x2="${w - 10}" y1="${Y(t)}" y2="${Y(t)}"/><text x="30" y="${Y(t) + 3}" text-anchor="end">${DS.fmt(t)}</text>`).join("")}</g>
      <path class="area" d="${hp}L${X(series.length - 1)} ${hgt - 24}L${X(0)} ${hgt - 24}Z"/><path class="hist" d="${hp}"/><path class="fc" d="${fp}"/>
      ${labels.map((l, i) => i % 3 === 0 || i === n - 1 ? `<text x="${X(i)}" y="${hgt - 6}" text-anchor="middle">${l}</text>` : "").join("")}
      <text x="${X(series.length)}" y="16" fill="#F4A340" style="fill:#D9822B">forecast →</text></svg>`;
  }
  function openCentre(id, medI) {
    const p = DS.phc(id); const r = DS.result(); const applied = DS.state.applied;
    medI = medI == null ? D.meds.reduce((a, m, i) => r.before[id][i].cover < r.before[id][a].cover ? i : a, 0) : medI;
    const inc = r.transfers.filter(t => t.to === id), out = r.transfers.filter(t => t.from === id);
    const hist = D.monthly[id][medI].slice(-24);
    const mNames = D.months.slice(-24).map(m => ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"][+m.slice(5) - 1] + m.slice(2, 4));
    const fc = [0, 1, 2].map(k => { const mo = (11 + k + 1) % 12; return [mo, D.base[id][medI] * D.meds[medI].season[mo] * 30.4]; });
    fc.unshift([11, D.base[id][medI] * D.meds[medI].season[11] * 30.4]);
    const labels = mNames.concat(["J27", "F27", "M27"]);
    $("#dTitle").innerHTML = `<div style="font:700 19px var(--display)">PHC ${p.name}</div><div class="muted" style="font-size:12.5px">${p.taluka} taluka · population ${DS.fmt(p.pop)} · ${p.precise ? "exact location" : "approximate location"}${p.cutoff ? " · 🌧 monsoon cut-off risk" : ""}</div>`;
    $("#dBody").innerHTML = `
      <div class="card" style="box-shadow:none"><div style="display:flex;align-items:center;gap:8px"><h3 style="flex:1">Monthly use & forecast</h3>
        <select id="dMed" style="width:auto">${D.meds.map((m, i) => `<option value="${i}" ${i === medI ? "selected" : ""}>${m.name}</option>`).join("")}</select></div>
        <div class="hint">Last 24 months (blue) and next 3 months forecast (saffron): recent level × learned seasonal pattern.</div>
        ${lineChart(hist, fc.slice(1).map(x => [x[0], x[1]]), labels.slice(0, hist.length + 3), 560, 210)}</div>
      <h3 style="margin:18px 0 8px">Stock by medicine</h3>
      ${D.meds.map((m, i) => { const b = r.before[id][i], a = r.after[id][i]; const pct = v => Math.min(100, Math.max(2, v / 45 * 100));
        return `<div class="medrow" style="display:flex;gap:10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line)"><div style="width:170px;font-weight:600;font-size:12.5px">${m.name}</div>
        <div style="flex:1"><div style="height:7px;background:var(--line);border-radius:9px;overflow:hidden"><i style="display:block;height:100%;width:${pct(b.cover)}%;background:${b.status === "red" ? "var(--red)" : b.status === "amber" ? "var(--amber)" : "var(--green)"}"></i></div>
        ${applied ? `<div style="height:7px;background:var(--line);border-radius:9px;overflow:hidden;margin-top:3px"><i style="display:block;height:100%;width:${pct(a.cover)}%;background:var(--blue)"></i></div>` : ""}</div>
        <div class="num" style="width:80px;text-align:right;font-size:12.5px">${Math.max(0, b.cover).toFixed(0)}${applied ? " → <b>" + Math.max(0, a.cover).toFixed(0) + "</b>" : ""} d</div></div>`; }).join("")}
      <div class="two" style="margin-top:18px">
        <div><h3>Incoming (${inc.length})</h3>${inc.slice(0, 12).map(t => `<div class="row" style="margin-top:6px"><div class="grow"><div class="t">${DS.fmt(t.qty)} × ${medName(t.med)}</div><div class="s">from ${pname(t.from)} · ${t.km} km</div></div></div>`).join("") || '<div class="faint">None</div>'}</div>
        <div><h3>Outgoing (${out.length})</h3>${out.slice(0, 12).map(t => `<div class="row" style="margin-top:6px"><div class="grow"><div class="t">${DS.fmt(t.qty)} × ${medName(t.med)}</div><div class="s">to ${pname(t.to)} · ${t.km} km</div></div></div>`).join("") || '<div class="faint">None</div>'}</div></div>
      <h3 style="margin-top:18px">Batches · ${medName(medI)}</h3>
      <table class="tbl"><tr><th>Batch</th><th>Qty</th><th>Expires in</th></tr>${D.stock[id][medI].map(b => `<tr><td>${b.batch}</td><td class="num">${DS.fmt(b.qty)}</td><td>${b.exp} days ${b.exp <= 75 ? '<span class="tag saffron">use first</span>' : ""}</td></tr>`).join("")}</table>
      ${!applied ? '<div class="faint" style="margin-top:12px">Tip: press “Rebalance district” to see this centre after the plan.</div>' : ""}`;
    $("#dMed").onchange = e => openCentre(id, +e.target.value);
    $("#drawer").classList.add("on"); $("#scrim").classList.add("on");
  }
  function closeDrawer() { $("#drawer").classList.remove("on"); $("#scrim").classList.remove("on"); }

  // ================= LOGISTICS =================
  function renderLogistics(why) {
    const el = $("#v-logistics"); const r = DS.result();
    if (!DS.state.applied) { el.innerHTML = `<div class="card" style="text-align:center;padding:60px"><h3>No plan yet</h3><div class="hint">Build a plan in the Command centre first.</div><button class="btn saffron" id="goCmd">Go to Command centre</button></div>`; $("#goCmd").onclick = () => show("command"); return; }
    const R = r.routes;
    const po = {}; r.orders.forEach(o => { po[o.med] = po[o.med] || { qty: 0, centres: new Set() }; po[o.med].qty += o.qty; po[o.med].centres.add(o.to); });
    el.innerHTML = `<div class="kpis">
      <div class="kpi"><div class="bar" style="background:var(--blue)"></div><div class="l">Van runs this fortnight</div><div class="v num">${R.trips.length}</div><div class="d">${DS.fmt(R.routeKm)} km in total</div></div>
      <div class="kpi"><div class="bar" style="background:var(--green)"></div><div class="l">Km saved vs one trip per transfer</div><div class="v num">${DS.fmt(R.kmSaved)}</div><div class="d good">↓ ${Math.round(100 * R.kmSaved / Math.max(1, R.naiveKm))}% of ${DS.fmt(R.naiveKm)} km</div></div>
      <div class="kpi"><div class="bar" style="background:var(--saffron)"></div><div class="l">Diesel saved</div><div class="v num">${DS.fmt(R.litresSaved)} L</div><div class="d good">${DS.rs(R.fuelRsSaved)} at ₹${r.prm.fuelPrice}/L</div></div>
      <div class="kpi"><div class="bar" style="background:var(--violet)"></div><div class="l">CO₂ avoided</div><div class="v num">${DS.fmt(R.co2KgSaved)} kg</div><div class="d">at ${r.prm.co2PerLitre} kg per litre</div></div></div>
      <div class="cmd"><div class="card mapcard" id="lHold">${mapSVG("lmap")}<div class="legend">■ District Drug Store · each colour is one van run</div></div>
      <div class="side"><div class="card"><h3>Van runs</h3><div class="hint">Pickups always happen before drops. Each run starts and ends at the District Drug Store.</div><div class="list" id="trips" style="max-height:470px"></div></div></div></div>
      <div class="card" style="margin-top:16px"><div style="display:flex;align-items:center"><h3 style="flex:1">Purchase order · only what sharing can't cover</h3><button class="btn ghost" id="poCsv">${I.download} Download CSV</button></div>
      <div class="hint">Sent to the District Drug Store. Without Nuvassa, every red centre would raise its own indent.</div>
      <table class="tbl"><tr><th>Medicine</th><th>Quantity</th><th>Centres</th><th>Govt. value</th></tr>${Object.entries(po).sort((a, b) => b[1].qty * D.meds[b[0]].govt - a[1].qty * D.meds[a[0]].govt).map(([m, o]) => `<tr><td><b>${medName(+m)}</b></td><td class="num">${DS.fmt(o.qty)} ${D.meds[m].unit}s</td><td>${o.centres.size}</td><td class="num">${DS.rs(o.qty * D.meds[m].govt)}</td></tr>`).join("") || '<tr><td colspan="4" class="faint">Nothing to buy. Sharing covers everything.</td></tr>'}
      <tr><td colspan="3"><b>Total</b></td><td class="num"><b>${DS.rs(r.orderValue)}</b></td></tr></table></div>`;
    const svg = $("#lmap"); svg.setAttribute("viewBox", palBox().join(" "));
    drawPHCs(svg, r.after, { med: -1 });
    const byId = Object.fromEntries(D.phcs.map(p => [p.id, p])); byId.DDS = DSEngine.DEPOT;
    $(".lyr-routes", svg).innerHTML = R.trips.map((t, i) => `<path class="route" data-i="${i}" stroke="${ROUTE_COLORS[i % ROUTE_COLORS.length]}" d="${t.stops.map((s, j) => { const [x, y] = DS.proj(byId[s].lon, byId[s].lat); return (j ? "L" : "M") + x + " " + y; }).join("")}"/>`).join("");
    $$(".route", svg).forEach((p, i) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 1200, delay: i * 120, fill: "forwards" }); });
    $("#trips").innerHTML = R.trips.map((t, i) => `<div class="row" data-i="${i}" style="cursor:pointer"><span class="dot" style="background:${ROUTE_COLORS[i % ROUTE_COLORS.length]}"></span><div class="grow"><div class="t">Run ${i + 1} · ${t.km} km · ${t.jobs} pickups & drops</div><div class="s">${t.stops.slice(1, -1).map(pname).join(" → ")}</div></div></div>`).join("");
    $$("#trips .row").forEach(rw => rw.onmouseenter = () => $$(".route", svg).forEach(p => p.style.opacity = p.dataset.i === rw.dataset.i ? 1 : .08));
    $("#trips").onmouseleave = () => $$(".route", svg).forEach(p => p.style.opacity = "");
    tipify(svg, $("#lHold"), id => `<b>PHC ${DS.phc(id).name}</b>${DS.phc(id).taluka}`);
    $("#poCsv").onclick = () => download("nuvassa-purchase-order.csv", "medicine,quantity,unit,centres,govt_value_rs\n" + Object.entries(po).map(([m, o]) => `${medName(+m)},${o.qty},${D.meds[m].unit},${o.centres.size},${Math.round(o.qty * D.meds[m].govt)}`).join("\n"));
  }
  function download(name, text, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type || "text/csv" })); a.download = name; a.click(); }

  // ================= SIMULATOR =================
  function renderSim(why) {
    const el = $("#v-sim");
    if (why === "set" && $("#simOut")) { simOut(); return; }
    const p = Object.assign({}, DSEngine.DEFAULTS, DS.state.params); const c = DS.state.custom || {};
    const S = (k, l, min, max, step, u) => `<div class="slider"><label>${l}<span id="sv-${k}">${p[k]}${u}</span></label><input type="range" min="${min}" max="${max}" step="${step}" value="${p[k]}" data-k="${k}" data-u="${u}"></div>`;
    el.innerHTML = `<div class="cmd" style="margin-top:0;grid-template-columns:380px 1fr">
      <div class="side"><div class="card"><h3>Planning rules</h3><div class="hint">Move a slider and the whole district re-plans in milliseconds.</div>
        ${S("horizon", "Planning horizon", 7, 30, 1, " days")}${S("safety", "Safety buffer", 0, 21, 1, " days")}${S("donorKeep", "Extra days a donor keeps", 0, 21, 1, " days")}${S("maxKm", "Max transfer distance", 10, 70, 5, " km")}${S("minDays", "Smallest shipment worth a trip", 1, 10, 1, " days")}
        <button class="btn ghost" id="simReset">${I.reset} Defaults</button></div>
        <div class="card"><h3>🚨 Outbreak builder</h3><div class="hint">What an ASHA worker's report does to demand.</div>
        <div class="two" style="gap:8px"><select id="oTal"><option value="">No outbreak</option>${[...new Set(D.phcs.map(x => x.taluka))].map(t => `<option ${c.taluka === t ? "selected" : ""}>${t}</option>`).join("")}</select>
        <select id="oSym">${Object.keys(DS.SYMPTOM_MEDS).map(s => `<option ${c.symptom === s ? "selected" : ""}>${s}</option>`).join("")}</select></div>
        ${`<div class="slider"><label>Demand multiplier<span id="sv-f">${(c.factor || 3)}×</span></label><input type="range" id="oF" min="1.5" max="6" step=".5" value="${c.factor || 3}"></div>`}</div></div>
      <div class="side"><div class="card" id="simOut"></div></div></div>`;
    $$("input[data-k]", el).forEach(inp => inp.oninput = () => {
      $("#sv-" + inp.dataset.k).textContent = inp.value + inp.dataset.u;
      clearTimeout(inp._t); inp._t = setTimeout(() => { const pr = Object.assign({}, DS.state.params, { [inp.dataset.k]: +inp.value }); DS.set({ params: pr, applied: true }); }, 60);
    });
    $("#simReset").onclick = () => { DS.set({ params: {}, custom: null }); renderSim("show"); };
    const oc = () => { const t = $("#oTal").value; DS.set({ custom: t ? { taluka: t, symptom: $("#oSym").value, factor: +$("#oF").value } : null, applied: true }); };
    $("#oTal").onchange = oc; $("#oSym").onchange = oc; $("#oF").oninput = () => { $("#sv-f").textContent = $("#oF").value + "×"; clearTimeout(window._of); window._of = setTimeout(oc, 80); };
    simOut();
  }
  function simOut() {
    const r = DS.result(); const box = $("#simOut");
    const M = [["Patients turned away", r.simBefore.patients, r.simAfter.patients, DS.fmt], ["Stock-out centre-days", r.simBefore.stockoutDays, r.simAfter.stockoutDays, DS.fmt],
      ["Out-of-pocket spend", r.simBefore.oop, r.simAfter.oop, DS.rs], ["Medicine expiring unused", r.wasteBefore, r.wasteAfter, DS.rs]];
    box.innerHTML = `<h3>Next ${r.prm.horizon} days · without vs with Nuvassa</h3><div class="hint">${DS.scenario().icon} ${DS.scenario().title}${DS.state.custom ? " + outbreak in " + DS.state.custom.taluka : ""}</div>
      <div class="grid" style="grid-template-columns:1fr 1fr;gap:14px">${M.map(([l, b, a, f]) => { const mx = Math.max(b, a, 1);
        return `<div class="kpi"><div class="l">${l}</div><svg viewBox="0 0 300 120" width="100%" class="bars"><rect x="30" y="${110 - 90 * b / mx}" width="100" height="${90 * b / mx}" rx="8" fill="var(--red)" opacity=".85"/><rect x="170" y="${110 - 90 * a / mx}" width="100" height="${90 * a / mx}" rx="8" fill="var(--green)"/>
        <text x="80" y="${104 - 90 * b / mx}" text-anchor="middle" style="font:700 13px SG;fill:var(--text)">${f(b)}</text><text x="220" y="${104 - 90 * a / mx}" text-anchor="middle" style="font:700 13px SG;fill:var(--text)">${f(a)}</text></svg>
        <div style="display:flex;justify-content:space-around;font-size:11.5px" class="muted"><span>Without</span><span>With Nuvassa</span></div></div>`; }).join("")}</div>
      <div class="three" style="margin-top:14px;gap:10px"><div class="kpi"><div class="l">Transfers</div><div class="v num" style="font-size:22px">${r.transfers.length}</div></div><div class="kpi"><div class="l">Van runs</div><div class="v num" style="font-size:22px">${r.routes.trips.length}</div></div><div class="kpi"><div class="l">Still to buy</div><div class="v num" style="font-size:22px">${DS.rs(r.orderValue)}</div></div></div>`;
  }

  // ================= IMPACT & ROI =================
  function renderImpact(why) {
    const el = $("#v-impact"); const r = DS.result();
    const saved = r.simBefore.patients - r.simAfter.patients, oop = r.simBefore.oop - r.simAfter.oop, waste = r.wasteBefore - r.wasteAfter;
    const roi = Object.assign({ districts: 36, cost: 6, realism: 50 }, DS.state.roi || {});
    const perYear = 365 / r.prm.horizon * roi.realism / 100;
    const benefit = (oop + waste + r.routes.fuelRsSaved) * perYear;            // per district per year (Rs)
    const cost = roi.cost * 1e5;
    el.innerHTML = `<div class="cmd" style="margin-top:0;grid-template-columns:1fr 1fr">
      <div class="card" style="background:linear-gradient(160deg,#0A1F44,#1D3B6E);color:#fff;border:0">
        <div style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;opacity:.7">Patients not turned away · next ${r.prm.horizon} days · Palghar</div>
        <div class="counter" id="bigCount" style="color:#7FD1B9;margin:10px 0">0</div>
        <div style="opacity:.8">${DS.scenario().icon} ${DS.scenario().title}. Each one is a mother, child or elder who leaves a PHC with medicine instead of a prescription for a private chemist.</div>
        <div class="three" style="margin-top:18px;gap:10px">
          <div><div style="font:700 22px SG" id="c1">0</div><div style="font-size:12px;opacity:.7">saved by patients</div></div>
          <div><div style="font:700 22px SG" id="c2">0</div><div style="font-size:12px;opacity:.7">medicine rescued from expiry</div></div>
          <div><div style="font:700 22px SG" id="c3">0</div><div style="font-size:12px;opacity:.7">van km avoided</div></div></div>
        <button class="btn saffron" id="repBtn" style="margin-top:20px">${I.download} One-click impact report (PDF)</button>
      </div>
      <div class="card"><h3>💰 ROI for the state</h3><div class="hint">Assumptions you can change. Benefits scale the 14-day simulation to a year, discounted by the realism factor.</div>
        <div class="slider"><label>Districts rolled out<span id="rv-d">${roi.districts}</span></label><input type="range" min="1" max="36" value="${roi.districts}" data-r="districts"></div>
        <div class="slider"><label>Cost per district per year<span id="rv-c">₹${roi.cost} lakh</span></label><input type="range" min="2" max="20" value="${roi.cost}" data-r="cost"></div>
        <div class="slider"><label>Realism factor (share of simulated benefit that shows up)<span id="rv-r">${roi.realism}%</span></label><input type="range" min="10" max="100" step="5" value="${roi.realism}" data-r="realism"></div>
        <div class="three" style="gap:10px;margin-top:10px">
          <div class="kpi"><div class="l">Benefit / year</div><div class="v num" style="font-size:22px;color:var(--green)">${DS.rs(benefit * roi.districts)}</div></div>
          <div class="kpi"><div class="l">Cost / year</div><div class="v num" style="font-size:22px">${DS.rs(cost * roi.districts)}</div></div>
          <div class="kpi"><div class="l">Return on ₹1</div><div class="v num" style="font-size:22px;color:var(--saffron-d)">₹${(benefit / cost).toFixed(1)}</div></div></div>
        <div class="faint" style="margin-top:8px;font-size:12px">Payback in about ${Math.max(1, Math.round(12 * cost / Math.max(1, benefit)))} month(s). Patients served per year across ${roi.districts} districts: ~${DS.fmt(saved * perYear * roi.districts)}. Benefit = patients' out-of-pocket savings + medicine not wasted + fuel. Synthetic inputs, for illustration.</div>
      </div></div>
      <div id="report" class="card" style="margin-top:16px">
        <div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid var(--navy);padding-bottom:12px"><img src="icons/logo-mark.svg" width="46"><div style="flex:1"><div style="font:700 22px SG">Nuvassa · Impact report</div><div class="muted">Palghar district · ${DS.scenario().title} · generated ${new Date().toLocaleString("en-IN")}</div></div><span class="tag saffron">Synthetic demo data</span></div>
        <div class="kpis" style="margin-top:14px">
          <div class="kpi"><div class="l">Patients served (vs. no plan)</div><div class="v num">${DS.fmt(saved)}</div></div>
          <div class="kpi"><div class="l">Out-of-pocket saved</div><div class="v num">${DS.rs(oop)}</div></div>
          <div class="kpi"><div class="l">Medicine saved from expiry</div><div class="v num">${DS.rs(waste)}</div></div>
          <div class="kpi"><div class="l">Centres at risk</div><div class="v num">${countStatus(r.before, "red", -1)} → ${countStatus(r.after, "red", -1)}</div></div></div>
        <div class="two" style="margin-top:14px"><div><h3>Top transfers</h3><table class="tbl">${r.transfers.slice().sort((a, b) => b.qty * D.meds[b.med].retail - a.qty * D.meds[a.med].retail).slice(0, 8).map(t => `<tr><td>${DS.fmt(t.qty)} × ${medName(t.med)}</td><td>${pname(t.from)} → ${pname(t.to)}</td></tr>`).join("")}</table></div>
        <div><h3>Logistics & purchasing</h3><table class="tbl"><tr><td>Van runs</td><td class="num">${r.routes.trips.length}</td></tr><tr><td>Km saved</td><td class="num">${DS.fmt(r.routes.kmSaved)}</td></tr><tr><td>Diesel saved</td><td class="num">${DS.fmt(r.routes.litresSaved)} L</td></tr><tr><td>New purchase needed</td><td class="num">${DS.rs(r.orderValue)}</td></tr><tr><td>Audit entries</td><td class="num">${DS.state.audit.length}</td></tr></table></div></div>
        <div class="faint" style="margin-top:12px;font-size:11.5px">Prepared for the District Health Officer, Palghar. Founder and CEO: ${DS_CONFIG.team.lead} · Co-founders: · ${DS_CONFIG.team.members.join(" · ")} · ${DS_CONFIG.team.institute}.</div></div>`;
    DS.countTo($("#bigCount"), saved, 1400); DS.countTo($("#c1"), oop, 1400, DS.rs); DS.countTo($("#c2"), waste, 1400, DS.rs); DS.countTo($("#c3"), r.routes.kmSaved, 1400);
    $$("input[data-r]", el).forEach(inp => inp.onchange = inp.oninput = () => { DS.state.roi = Object.assign(roi, { [inp.dataset.r]: +inp.value }); DS.save(true); clearTimeout(window._roi); window._roi = setTimeout(() => renderImpact(), 50); });
    $("#repBtn").onclick = () => { DS.log("District officer", "Impact report exported", DS.scenario().title); window.print(); };
  }

  // ================= INTEGRATIONS & AUDIT =================
  function renderInteg(why) {
    const el = $("#v-integ");
    el.innerHTML = `<div class="two">
      <div class="card"><div style="display:flex;align-items:center;gap:10px"><div class="ic" style="width:44px;height:44px;border-radius:12px;background:rgba(44,91,168,.12);display:grid;place-items:center;font-size:22px">🏛️</div>
        <div style="flex:1"><h3>e-Aushadhi / DVDMS connector</h3><div class="muted" style="font-size:12.5px">Drugs & Vaccine Distribution Management System (state instance)</div></div><span class="tag ${DS.state.eaConnected ? "green" : "amber"}" id="eaTag">${DS.state.eaConnected ? "Sandbox connected" : "Not connected"}</span></div>
        <div class="hint" style="margin-top:10px">In production Nuvassa reads facility-wise stock, batch and expiry nightly from the state's e-Aushadhi API, and pushes transfer indents back. Here the connection is simulated with a sandbox.</div>
        <table class="tbl"><tr><th>e-Aushadhi field</th><th>Nuvassa field</th></tr><tr><td>facility_code</td><td>phc_id</td></tr><tr><td>drug_code / drug_name</td><td>medicine</td></tr><tr><td>batch_no</td><td>batch</td></tr><tr><td>current_stock</td><td>qty</td></tr><tr><td>expiry_date</td><td>exp (days)</td></tr><tr><td>issue_qty (daily)</td><td>usage history</td></tr></table>
        <div style="display:flex;gap:8px;margin-top:12px"><button class="btn primary" id="eaBtn">${DS.state.eaConnected ? "Sync now" : "Connect sandbox"}</button><span class="faint" id="eaMsg" style="align-self:center;font-size:12px">${DS.state.eaSync ? "Last sync " + DS.state.eaSync : ""}</span></div></div>
      <div class="card"><h3>📄 Upload real stock data (CSV)</h3><div class="hint">Works today: upload a stock file in this format and every screen re-plans with it.</div>
        <div class="code">phc_id,medicine,batch,qty,expiry_days\nPHC-15,Paracetamol 500 mg,B12345,4200,210</div>
        <div style="display:flex;gap:8px;margin-top:12px"><button class="btn ghost" id="tplBtn">${I.download} Template with current stock</button><label class="btn primary" style="cursor:pointer">Upload CSV<input type="file" id="csvIn" accept=".csv" hidden></label>${DS.state.stockOverride ? '<button class="btn ghost" id="csvClr">Use demo data</button>' : ""}</div>
        <div id="csvMsg" class="faint" style="margin-top:8px;font-size:12px">${DS.state.stockOverride ? "Using uploaded stock file." : ""}</div>
        <h3 style="margin-top:18px">📶 SMS fallback</h3><div class="hint">Pharmacists without data can confirm by SMS. Format:</div>
        <div class="sms">DS RECV &lt;transfer-code&gt; · DS SENT &lt;transfer-code&gt; · DS STOCK &lt;med&gt; &lt;qty&gt; · DS ALERT &lt;symptom&gt; &lt;cases&gt;</div></div></div>
      <div class="card" style="margin-top:16px"><div style="display:flex;align-items:center;gap:10px"><h3 style="flex:1">🔗 Tamper-evident audit trail</h3><span id="vRes" class="tag blue">${DS.state.audit.length} entries</span><button class="btn ghost" id="verBtn">Verify chain</button></div>
        <div class="hint">Every scenario, plan, dispatch, receipt, scan and report is logged. Each entry carries the SHA-256 hash of the one before it, so editing any past entry breaks the chain. This deters pilferage and paper-only transfers.</div>
        <div class="chain">${DS.state.audit.slice().reverse().map(e => `<div class="block"><span class="tag ${e.actor.startsWith("Pharm") ? "green" : e.actor.startsWith("ASHA") ? "red" : "blue"}">${e.actor}</span><div><b>${e.action}</b> · ${e.detail}<div class="h">#${e.hash.slice(0, 16)}… ← ${e.prev.slice(0, 10)}…</div></div><span class="faint" style="font-size:11px">${new Date(e.ts).toLocaleTimeString("en-IN")}</span></div>`).join("") || '<div class="faint">No entries yet. Use the app and they appear here.</div>'}</div></div>`;
    $("#eaBtn").onclick = async () => {
      $("#eaBtn").disabled = true; $("#eaMsg").textContent = "Authenticating…";
      await new Promise(r => setTimeout(r, 700)); $("#eaMsg").textContent = "Pulling 46 facilities × 12 drugs…";
      await new Promise(r => setTimeout(r, 900));
      const ts = new Date().toLocaleTimeString("en-IN"); DS.set({ eaConnected: true, eaSync: ts }); DS.log("System", "e-Aushadhi sandbox sync", D.phcs.length + " facilities, " + Object.values(D.stock).flat(2).length + " batches");
      DS.toast("Synced with e-Aushadhi sandbox", "🏛️");
    };
    $("#tplBtn").onclick = () => download("nuvassa-stock.csv", "phc_id,medicine,batch,qty,expiry_days\n" + D.phcs.flatMap(p => D.meds.flatMap((m, i) => D.stock[p.id][i].map(b => `${p.id},${m.name},${b.batch},${b.qty},${b.exp}`))).join("\n"));
    $("#csvIn").onchange = async e => {
      const f = e.target.files[0]; if (!f) return; const txt = await f.text();
      const lines = txt.trim().split(/\r?\n/); const hd = lines.shift().split(",").map(s => s.trim());
      const ix = n => hd.indexOf(n); if (["phc_id", "medicine", "qty", "expiry_days"].some(n => ix(n) < 0)) { $("#csvMsg").textContent = "Missing columns. Use the template."; return; }
      const stock = {}; D.phcs.forEach(p => stock[p.id] = D.meds.map(() => [])); let n = 0, bad = 0;
      for (const ln of lines) { const c = ln.split(","); const pi = c[ix("phc_id")], mi = D.meds.findIndex(m => m.name === c[ix("medicine")]);
        if (!stock[pi] || mi < 0) { bad++; continue; } stock[pi][mi].push({ batch: c[ix("batch")] || "UPL" + n, qty: +c[ix("qty")] || 0, exp: +c[ix("expiry_days")] || 365 }); n++; }
      DS.set({ stockOverride: stock, csvStamp: Date.now(), applied: false }); DS.log("District officer", "Stock CSV uploaded", n + " batches" + (bad ? ", " + bad + " rows skipped" : ""));
      DS.toast("Loaded " + n + " batches. Re-planning…", "📄");
    };
    const cc = $("#csvClr"); if (cc) cc.onclick = () => DS.set({ stockOverride: null, applied: false });
    $("#verBtn").onclick = async () => { const ok = await DS.verify(); $("#vRes").className = "tag " + (ok ? "green" : "red"); $("#vRes").textContent = ok ? "Chain intact ✓" : "Tampering detected ✗"; };
  }

  // ================= FUTURE =================
  function renderFuture() {
    const el = $("#v-future");
    const F = [["💉", "Vaccines & cold chain", "Same engine on eVIN data: move vaccine vials between cold-chain points before they expire, with temperature-log checks.", "rgba(44,91,168,.12)", "Phase 2"],
      ["🩸", "Blood banks", "Match blood units by group and expiry across banks using e-RaktKosh data. Platelets last only 5 days.", "rgba(229,72,77,.12)", "Phase 2"],
      ["🏪", "Jan Aushadhi Kendras", "Share generic stock between Jan Aushadhi stores and PHCs so patients always find the low-cost option.", "rgba(47,163,122,.12)", "Phase 3"],
      ["🗺️", "State & national scale", "36 districts in Maharashtra, then any state on e-Aushadhi. One national view for NHM.", "rgba(244,163,64,.16)", "Phase 3"],
      ["🛰️", "Climate-aware planning", "Pull IMD rainfall forecasts to trigger monsoon pre-positioning automatically, not by calendar.", "rgba(110,91,214,.12)", "Phase 2"],
      ["🧠", "Smarter forecasts", "Add disease-surveillance (IHIP) signals and festivals/migration to the demand model.", "rgba(14,165,183,.12)", "Phase 2"]];
    const P = [["Days 1–15", "Set-up", "MoU with Palghar DHO · e-Aushadhi read access · train 46 pharmacists & ASHA supervisors"],
      ["Days 16–45", "Shadow mode", "Nuvassa plans every week; officers compare with their own decisions"],
      ["Days 46–75", "Live transfers", "Officers approve the plan · vans follow Nuvassa routes · SMS fallback on"],
      ["Days 76–90", "Measure & scale", "Stock-out days, out-of-pocket spend, wastage vs. last year → case for state rollout"]];
    el.innerHTML = `<div class="three">${F.map((f, i) => `<div class="card future" data-go="${["cold", "blood", "jak", "state", "climate", "signals"][i]}" style="cursor:pointer"><span class="tag blue soon">${f[4]} · try it →</span><div class="feature"><div class="ic" style="background:${f[3]}">${f[0]}</div><div><h3>${f[1]}</h3><div class="muted" style="font-size:13px">${f[2]}</div></div></div></div>`).join("")}</div>
      <div class="hint" style="margin:10px 2px 0">Each card opens a working preview of that module on synthetic data.</div>
      <div class="card" style="margin-top:16px"><h3>90-day Palghar pilot</h3><div class="hint">How we would prove it in the real district</div>
        <svg viewBox="0 0 1000 150" width="100%">${P.map((p, i) => `<g transform="translate(${i * 250},0)"><rect x="4" y="20" width="238" height="10" rx="5" fill="${["#2C5BA8", "#6D28D9", "#C2410C", "#2FA37A"][i]}"/><circle cx="10" cy="25" r="9" fill="#fff" stroke="${["#2C5BA8", "#6D28D9", "#C2410C", "#2FA37A"][i]}" stroke-width="4"/>
        <text x="4" y="58" style="font:700 13px SG;fill:var(--text)">${p[0]} · ${p[1]}</text><foreignObject x="4" y="66" width="232" height="80"><div xmlns="http://www.w3.org/1999/xhtml" style="font-size:12px;color:var(--muted);line-height:1.4">${p[2]}</div></foreignObject></g>`).join("")}</svg></div>
      <div class="card" style="margin-top:16px"><h3>Business model</h3><div class="three" style="margin-top:8px">
        <div><b>Who pays</b><div class="muted">State health department, under the National Health Mission's supply-chain budget. Pilots can be CSR-funded.</div></div>
        <div><b>How</b><div class="muted">Software-as-a-service per district per year, plus one-time integration and training.</div></div>
        <div><b>Why they buy</b><div class="muted">Fewer stock-outs (an NHM indicator), less expired stock, lower emergency local purchase, and an audit trail.</div></div></div></div>`;
    $$("[data-go]", el).forEach(c => c.onclick = () => show(c.dataset.go));
  }

  // ================= METHOD =================
  function renderMethod() {
    const el = $("#v-method");
    el.innerHTML = `<div class="two"><div class="card"><h3>How Nuvassa decides</h3><div class="steps" style="margin-top:12px">
      <div class="step"><div><b>Learn demand.</b> Two years of daily usage → a seasonal index per medicine (ORS peaks in May, malaria kits in August, anti-snake venom in July).<br><span class="faint">Python · pandas</span></div></div>
      <div class="step"><div><b>Forecast.</b> Each centre's last 28 days, with the season removed, projected into the coming weeks. Backtest error: <b>${D.backtestMAPE}%</b> (median, 28 days).</div></div>
      <div class="step"><div><b>Flag risk.</b> Days of stock left = usable stock ÷ forecast daily use. Stock that will expire before use doesn't count.</div></div>
      <div class="step"><div><b>Match.</b> Each centre at risk, most urgent first, gets stock from the nearest centre with spare. Donors keep their own buffer. Earliest-expiring batches move first, but only what the receiver can use in time.</div></div>
      <div class="step"><div><b>Rescue expiry.</b> Stock that would expire unused moves to a busier centre nearby.</div></div>
      <div class="step"><div><b>Route & order.</b> Pickups and drops are chained into van runs from the District Drug Store. Whatever sharing can't cover becomes one purchase order.</div></div>
      <div class="step"><div><b>Prove it.</b> Simulate 14 days with and without the plan: patients turned away, stock-out days, out-of-pocket spend, waste.</div></div></div></div>
      <div class="side"><div class="card"><h3>What's real, what's synthetic</h3><table class="tbl">
        <tr><td>46 PHC names & talukas</td><td><span class="tag green">Real</span> Maharashtra DHS list</td></tr>
        <tr><td>India, state & district maps</td><td><span class="tag green">Real</span> official boundaries</td></tr>
        <tr><td>12 medicines</td><td><span class="tag green">Real</span> India's essential medicines list</td></tr>
        <tr><td>Stock, usage, batches, expiry</td><td><span class="tag saffron">Synthetic</span> realistic patterns</td></tr>
        <tr><td>PHC map positions</td><td><span class="tag amber">Approximate</span> 4 exact (Talasari)</td></tr></table></div>
        <div class="card"><h3>Built with</h3><div class="muted">Python (pandas, NumPy, Shapely) for data and forecasting · plain JavaScript for the live planner, SVG maps and charts · works offline and installs to a phone home screen · Claude for “Ask Nuvassa”.</div></div>
        <div class="card" style="display:flex;gap:16px;align-items:center"><div id="qrBox" style="background:#fff;padding:8px;border-radius:12px"></div><div><h3>Try it on your phone</h3><div class="muted" style="font-size:13px">Scan to open the pharmacist app. Tap Share → Add to Home Screen to install it.</div></div></div>
        <div class="card"><h3>Team</h3><div><b>${DS_CONFIG.team.lead}</b> · Founder and CEO</div>${DS_CONFIG.team.members.map(m => `<div>${m}</div>`).join("")}<div class="muted" style="margin-top:4px">${DS_CONFIG.team.institute}</div></div></div></div>`;
    renderQR($("#qrBox"), 150);
  }
  function appUrl() { const u = DS_CONFIG.publicUrl || location.href.split("?")[0].split("#")[0]; return u.replace(/index\.html$/, "").replace(/showcase\.html$/, "") + "?view=phone"; }
  function renderQR(box, size) {
    if (!window.qrcode) return;
    const q = qrcode(0, "M"); q.addData(appUrl()); q.make();
    box.innerHTML = q.createSvgTag({ cellSize: Math.floor(size / q.getModuleCount()), margin: 0 });
  }
  function showQR() {
    $("#dTitle").innerHTML = `<div style="font:700 19px var(--display)">Open Nuvassa on your phone</div>`;
    $("#dBody").innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:14px;padding:20px"><div id="qrBig" style="background:#fff;padding:16px;border-radius:20px;box-shadow:var(--shadow)"></div>
      <div class="code" style="text-align:center">${appUrl()}</div><div class="muted" style="text-align:center;max-width:380px">Scan with the iPhone camera. In Safari tap <b>Share → Add to Home Screen</b>. After the first open it works offline.</div></div>`;
    renderQR($("#qrBig"), 300);
    $("#drawer").classList.add("on"); $("#scrim").classList.add("on");
  }

  // ================= start =================
  if (!DS.state.audit.length) DS.log("System", "Nuvassa started", "Palghar · " + D.phcs.length + " PHCs · synthetic demo data");
  shell(); show("command");
  if (!$("#splash").classList.contains("gone")) { /* wait for Enter */ } else setTimeout(() => introZoom(), 200);
  window.DSDash = { show, apply, openCentre };
})();
