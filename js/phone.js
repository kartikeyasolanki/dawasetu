/* Nuvassa phone app: pharmacist and ASHA view in English, Hindi and Marathi.
   Works offline (installed to the home screen); actions taken offline wait in a queue and sync when the network returns. */
(function () {
  "use strict";
  const D = DS.D;
  const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  document.body.classList.add("phone");
  let tab = "home";
  const T = () => window.DS_I18N[DS.state.lang] || window.DS_I18N.en;
  const medName = i => DS.state.lang === "en" ? D.meds[i].name : (window.DS_MEDNAMES[DS.state.lang] || [])[i] || D.meds[i].name;
  const online = () => DS.state.online !== false && navigator.onLine;
  const colour = s => s === "red" ? "var(--red)" : s === "amber" ? "var(--amber)" : "var(--green)";

  const IC = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
    stock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 10h18M9 4v16"/></svg>',
    scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10"/></svg>',
    report: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="3.2"/><path d="M5 20c1.2-3.6 4-5 7-5s5.8 1.4 7 5"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
  };

  // ---------- shell ----------
  function shell() {
    $("#root").innerHTML = `<div class="ph">
      <div class="ph-top">
        <div class="row1"><img src="icons/logo-mark-light.svg" alt=""><div class="w"><span class="nvlogo">n<span class="nvcap"><i></i><i></i></span>vassa</span></div><div class="sp"></div>
          <div class="lang">${["en", "hi", "mr"].map(l => `<button data-l="${l}">${{ en: "EN", hi: "हि", mr: "मरा" }[l]}</button>`).join("")}</div></div>
        <div class="hello" id="pHello"></div>
        <div class="centre"><span id="pCentre"></span></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="net" id="pNet"><i></i><span></span></span><span class="net" style="background:rgba(255,212,59,.22)" id="pSyn"></span></div>
      </div>
      <div class="ph-body">
        <div class="ptab" id="t-home"></div><div class="ptab" id="t-stock"></div><div class="ptab" id="t-report"></div><div class="ptab" id="t-more"></div>
        <div style="text-align:center;font-size:11px;color:var(--faint);padding:10px 0 4px">Nuvassa · Founder and CEO: Kartikeya Solanki · Co-founders: Hrishikesh Shashikant Deshmukh (CPGA) · Keerthivasan J (COO) · IIM Mumbai</div>
      </div>
      <nav class="tabbar">
        <button data-t="home">${IC.home}<span></span></button><button data-t="stock">${IC.stock}<span></span></button>
        <button class="scanbtn" data-t="scan" aria-label="Scan">${IC.scan}</button>
        <button data-t="report">${IC.report}<span></span></button><button data-t="more">${IC.more}<span></span></button>
      </nav></div>`;
    $$(".lang button").forEach(b => b.onclick = () => { DS.set({ lang: b.dataset.l }); DS.log("Pharmacist", "Language changed", b.dataset.l); });
    $$(".tabbar button").forEach(b => b.onclick = () => b.dataset.t === "scan" ? openScanner() : go(b.dataset.t));
  }
  function go(t) { tab = t; render(); window.scrollTo({ top: 0, behavior: "smooth" }); }

  // ---------- data for my centre ----------
  function mine() {
    const r = DS.result(), id = DS.state.phc, applied = DS.state.applied;
    const st = (applied ? r.after : r.before)[id];
    const meds = D.meds.map((m, i) => ({ i, m, s: st[i] })).sort((a, b) => a.s.cover - b.s.cover);
    const inc = applied ? r.transfers.filter(t => t.to === id) : [], out = applied ? r.transfers.filter(t => t.from === id) : [];
    return { r, id, p: DS.phc(id), applied, meds, inc, out };
  }

  // ---------- offline queue ----------
  function act(item) {
    if (online()) return apply(item);
    DS.set({ queue: (DS.state.queue || []).concat([Object.assign({ at: new Date().toISOString() }, item)]) });
    DS.toast(T().offline, "📶");
  }
  function apply(item) {
    if (item.type === "recv") { DS.set({ confirmed: Object.assign({}, DS.state.confirmed, { [item.k]: true }) }); DS.log("Pharmacist " + DS.phc(item.to).name, "Transfer received", item.label); DS.toast(T().received); }
    if (item.type === "send") { DS.set({ dispatched: Object.assign({}, DS.state.dispatched, { [item.k]: true }) }); DS.log("Pharmacist " + DS.phc(item.from).name, "Transfer dispatched", item.label); DS.toast(T().dispatched); }
    if (item.type === "report") { DS.set({ reports: (DS.state.reports || []).concat([item.rep]) }); DS.log("ASHA worker", "Outbreak report", `${item.rep.symptom} · ${item.rep.taluka} · ${item.rep.cases} cases`); DS.toast(T().sent, "📣"); }
    if (item.type === "scan") { DS.set({ scanned: (DS.state.scanned || []).concat([item.x]) }); DS.log("Pharmacist " + DS.phc(item.x.phc).name, "Stock received by QR scan", `${item.x.qty} × ${D.meds[item.x.med].name} · batch ${item.x.batch}`); DS.toast(T().stockUpdated); }
  }
  function flush() {
    const q = DS.state.queue || []; if (!q.length || !online()) return;
    DS.set({ queue: [] }); q.forEach(apply);
    DS.log("System", "Offline queue synced", q.length + " actions");
  }
  window.addEventListener("online", flush);

  // ---------- render ----------
  function render() {
    const t = T(), my = mine();
    document.documentElement.lang = DS.state.lang;
    $$(".lang button").forEach(b => b.classList.toggle("on", b.dataset.l === DS.state.lang));
    $$(".tabbar button[data-t]").forEach(b => { b.classList.toggle("on", b.dataset.t === tab); const s = b.querySelector("span"); if (s) s.textContent = t[b.dataset.t]; });
    $("#pHello").textContent = t.hello;
    $("#pCentre").textContent = my.p.name + " · " + my.p.taluka;
    const n = $("#pNet"); n.classList.toggle("off", !online()); n.querySelector("span").textContent = online() ? t.online : t.offline + ((DS.state.queue || []).length ? ` (${DS.state.queue.length})` : "");
    $("#pSyn").textContent = t.synthetic;
    $$(".ptab").forEach(el => el.classList.toggle("on", el.id === "t-" + tab));
    ({ home, stock, report, more })[tab](my, t);
  }

  function ring(ok, total) {
    const C = 2 * Math.PI * 42, f = ok / total;
    const col = f > .8 ? "var(--green)" : f > .5 ? "var(--amber)" : "var(--red)";
    return `<svg width="104" height="104" viewBox="0 0 104 104"><circle cx="52" cy="52" r="42" fill="none" stroke="var(--line)" stroke-width="10"/>
      <circle cx="52" cy="52" r="42" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" transform="rotate(-90 52 52)" class="ringarc" data-off="${C * (1 - f)}" style="transition:stroke-dashoffset 1.1s cubic-bezier(.2,.8,.2,1)"/>
      <text x="52" y="50" text-anchor="middle" style="font:700 24px var(--display);fill:var(--text)">${ok}/${total}</text>
      <text x="52" y="67" text-anchor="middle" style="font:600 10px Inter;fill:var(--muted)">${T().healthy}</text></svg>`;
  }

  function trCard(tr, dir, t) {
    const k = DS.tkey(tr), done = dir === "in" ? DS.state.confirmed[k] : DS.state.dispatched[k];
    const sent = DS.state.dispatched[k];
    const other = DS.phc(dir === "in" ? tr.from : tr.to);
    const queued = (DS.state.queue || []).some(q => q.k === k);
    const exp = tr.batches && tr.batches.length ? Math.min.apply(null, tr.batches.map(b => b.exp)) : null;
    return `<div class="tr ${done ? "done" : ""}">
      <div class="top2"><span class="tag ${dir === "in" ? "green" : "blue"}">${dir === "in" ? "⬇" : "⬆"} ${DS.fmt(tr.qty)} ${t.tabs}</span>${tr.rescue ? '<span class="tag violet">expiry rescue</span>' : ""}<span class="med" style="flex:1;text-align:right">${esc(medName(tr.med))}</span></div>
      <div class="meta">${dir === "in" ? t.from : t.to}: <b>${esc(other.name)}</b> · ${tr.km} km${exp != null ? " · exp. " + exp + " d" : ""}${dir === "in" && sent ? " · 🚚" : ""}</div>
      <div class="acts">${done ? `<span class="tag green" style="padding:8px 12px">${dir === "in" ? t.received : t.dispatched}</span>` : queued ? `<span class="tag amber" style="padding:8px 12px">⏳ ${t.queue}</span>` :
        `<button class="btn ${dir === "in" ? "primary" : "saffron"}" data-k="${esc(k)}" data-d="${dir}">${dir === "in" ? t.confirmRecv : t.confirmSend}</button>`}</div></div>`;
  }

  function home(my, t) {
    const ok = my.meds.filter(x => x.s.status === "green").length;
    const alerts = my.meds.filter(x => x.s.status !== "green").slice(0, 5);
    const el = $("#t-home");
    el.innerHTML = `<div class="pcard"><div class="ring-wrap">${ring(ok, D.meds.length)}<div style="flex:1">
        <div style="font:700 16px var(--display)">${esc(my.p.name)} PHC</div>
        <div class="faint" style="font-size:12px;margin:2px 0 10px">${DS.scenario().title}</div>
        <div class="ph-kpis"><div><b style="color:var(--red)">${my.meds.filter(x => x.s.status === "red").length}</b><span>${t.out}</span></div><div><b style="color:var(--green)">${my.inc.length}</b><span>⬇ ${t.inShort}</span></div><div><b style="color:var(--blue)">${my.out.length}</b><span>⬆ ${t.outShort}</span></div></div>
      </div></div></div>
      <div class="pcard"><div style="display:flex;align-items:center"><h4 style="flex:1">${t.alerts}</h4><button class="btn ghost" id="pListen" style="padding:6px 10px">${IC.speaker} ${t.listen}</button></div>
        ${alerts.length ? alerts.map(x => `<div class="medrow"><span class="dot" style="width:10px;height:10px;border-radius:50%;background:${colour(x.s.status)}"></span><div style="flex:1"><div style="font-weight:600">${esc(medName(x.i))}</div><div class="faint" style="font-size:12px">${t.runsOut} ${Math.max(0, x.s.cover).toFixed(0)} ${t.days}</div></div><span class="tag ${x.s.status}">${x.s.status === "red" ? t.out : t.atRisk}</span></div>`).join("") : `<div class="faint">${t.none}</div>`}
      </div>
      <div class="pcard"><h4>${t.incoming}</h4><div style="display:flex;flex-direction:column;gap:8px">${my.inc.length ? my.inc.map(x => trCard(x, "in", t)).join("") : `<div class="faint">${my.applied ? t.none : "⏳ " + waitMsg()}</div>`}</div></div>
      <div class="pcard"><h4>${t.outgoing}</h4><div style="display:flex;flex-direction:column;gap:8px">${my.out.length ? my.out.map(x => trCard(x, "out", t)).join("") : `<div class="faint">${t.none}</div>`}</div></div>`;
    requestAnimationFrame(() => $$(".ringarc").forEach(c => c.style.strokeDashoffset = c.dataset.off));
    el.querySelectorAll("button[data-k]").forEach(b => b.onclick = () => {
      const tr = my.r.transfers.find(x => DS.tkey(x) === b.dataset.k); if (!tr) return;
      const label = `${tr.qty} × ${D.meds[tr.med].name} ${DS.phc(tr.from).name} → ${DS.phc(tr.to).name}`;
      act({ type: b.dataset.d === "in" ? "recv" : "send", k: b.dataset.k, from: tr.from, to: tr.to, label });
    });
    $("#pListen").onclick = () => {
      const parts = alerts.slice(0, 3).map(x => t.alertSpeak(medName(x.i), Math.max(0, Math.round(x.s.cover))));
      my.inc.slice(0, 2).forEach(x => parts.push(t.transferSpeak(x.qty, medName(x.med), DS.phc(x.from).name)));
      DS.speak(parts.join(" ") || t.none, DS.state.lang);
    };
  }
  function waitMsg() { return { en: "Waiting for today's district plan", hi: "आज की ज़िला योजना का इंतज़ार", mr: "आजच्या जिल्हा योजनेची प्रतीक्षा" }[DS.state.lang]; }

  function stock(my, t) {
    const max = 60;
    $("#t-stock").innerHTML = `<div class="pcard"><h4>${t.myStock} · ${esc(my.p.name)}</h4>
      ${my.meds.map(x => { const b = DS.result().before[my.id][x.i]; const pct = Math.min(100, Math.max(2, x.s.cover / max * 100));
        return `<div class="medrow"><div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:13.5px">${esc(medName(x.i))}</b><span class="num" style="font-size:12.5px;color:${colour(x.s.status)};font-weight:700">${Math.max(0, x.s.cover).toFixed(0)} ${t.days}</span></div>
          <div class="faint" style="font-size:11.5px">${DS.fmt(x.s.onHand)} ${t.tabs}${my.applied && Math.round(b.cover) !== Math.round(x.s.cover) ? ` · ${Math.max(0, b.cover).toFixed(0)} → ${Math.max(0, x.s.cover).toFixed(0)} ${t.days}` : ""}${x.s.waste > 0 ? ` · ⚠ ${DS.fmt(x.s.waste)} exp.` : ""}</div>
          <div class="bar"><i style="width:${pct}%;background:${colour(x.s.status)}"></i></div></div></div>`; }).join("")}
      <button class="btn saffron big" id="pScan2" style="width:100%;justify-content:center;margin-top:12px">${IC.scan} ${t.update}</button></div>`;
    $("#pScan2").onclick = openScanner;
  }

  function report(my, t) {
    const tal = Array.from(new Set(D.phcs.map(p => p.taluka)));
    const f = report.f || (report.f = { symptom: "diarrhoea", taluka: my.p.taluka, cases: 12 });
    const code = { diarrhoea: "DIA", fever: "FEV", malaria: "MAL", snake: "SNK" }[f.symptom];
    const sms = `DS RPT ${my.id} ${f.taluka.toUpperCase().slice(0, 4)} ${code} ${f.cases}`;
    $("#t-report").innerHTML = `<div class="pcard"><h4>📣 ${t.ashaTitle}</h4><div class="faint" style="font-size:12.5px;margin-bottom:12px">${t.ashaHint}</div>
        <div style="font-weight:600;font-size:13px;margin-bottom:6px">${t.symptom}</div>
        <div class="chipset" id="rSym">${["diarrhoea", "fever", "malaria", "snake"].map(s => `<button data-s="${s}" class="${f.symptom === s ? "on" : ""}">${t[s]}</button>`).join("")}</div>
        <div style="font-weight:600;font-size:13px;margin:12px 0 6px">${t.village}</div>
        <select id="rTal">${tal.map(x => `<option ${x === f.taluka ? "selected" : ""}>${x}</option>`).join("")}</select>
        <div style="font-weight:600;font-size:13px;margin:12px 0 6px">${t.cases}: <b id="rCv">${f.cases}</b></div>
        <input type="range" id="rCases" min="3" max="60" value="${f.cases}">
        <button class="btn primary big" id="rSend" style="width:100%;justify-content:center;margin-top:12px">${t.send}</button></div>
      <div class="pcard"><h4>✉️ ${t.smsTitle}</h4><div class="sms">${esc(sms)}</div>
        <a class="btn ghost" id="rSms" style="margin-top:10px;width:100%;justify-content:center" href="sms:?&body=${encodeURIComponent(sms)}">${t.smsBtn}</a>
        <div class="faint" style="font-size:11.5px;margin-top:8px">Works on 2G and basic phones. The district SMS gateway reads the code and updates Nuvassa.</div></div>
      ${(DS.state.reports || []).length ? `<div class="pcard"><h4>✓</h4>${DS.state.reports.map(x => `<div class="medrow"><span class="tag red">${t[x.symptom] || x.symptom}</span><div style="flex:1">${esc(x.taluka)} · ${x.cases}</div></div>`).join("")}</div>` : ""}`;
    $$("#rSym button").forEach(b => b.onclick = () => { f.symptom = b.dataset.s; render(); });
    $("#rTal").onchange = e => { f.taluka = e.target.value; render(); };
    $("#rCases").oninput = e => { f.cases = +e.target.value; $("#rCv").textContent = f.cases; };
    $("#rCases").onchange = () => render();
    $("#rSend").onclick = () => {
      const rep = { taluka: f.taluka, symptom: f.symptom, cases: f.cases, factor: Math.min(3.5, 1.4 + f.cases / 15), phc: my.id, ts: new Date().toISOString() };
      act({ type: "report", k: "rep" + Date.now(), rep });
      if (navigator.vibrate) navigator.vibrate(60);
    };
  }

  function more(my, t) {
    const q = DS.state.queue || [];
    $("#t-more").innerHTML = `<div class="pcard"><h4>${t.centre}</h4><select id="mPhc">${D.phcs.map(p => `<option value="${p.id}" ${p.id === my.id ? "selected" : ""}>${esc(p.name)} · ${p.taluka}</option>`).join("")}</select></div>
      <div class="pcard">
        ${toggle("mVoice", t.voice, DS.state.voice !== false)}
        ${toggle("mDark", t.theme, DS.state.theme === "dark")}
        ${toggle("mOff", "2G / offline mode (demo)", DS.state.online === false)}
      </div>
      <div class="pcard"><h4>⏳ ${t.queue} (${q.length})</h4>${q.length ? q.map(x => `<div class="medrow"><span class="tag amber">${x.type}</span><div style="flex:1;font-size:12.5px">${esc(x.label || (x.rep ? x.rep.symptom + " · " + x.rep.taluka : x.x ? D.meds[x.x.med].name : ""))}</div></div>`).join("") + `<button class="btn primary" id="mSync" style="width:100%;justify-content:center;margin-top:10px" ${online() ? "" : "disabled"}>Sync now</button>` : `<div class="faint">${t.none}</div>`}</div>
      <div class="pcard"><h4>${t.about}</h4><div style="font-size:13px;line-height:1.55">No patient turned away while medicine sits next door.<br><span class="faint">पास में दवा हो, तो कोई मरीज़ खाली हाथ न लौटे।</span></div>
        <div class="faint" style="font-size:12px;margin-top:10px">Palghar district · ${D.phcs.length} real PHC names · ${t.synthetic}.<br>Founder and CEO: Kartikeya Solanki · Co-founders: Hrishikesh Shashikant Deshmukh (CPGA) · Keerthivasan J (COO) · IIM Mumbai</div>
        <a class="btn ghost" href="?view=desk" style="margin-top:12px;width:100%;justify-content:center">Open district command centre</a></div>`;
    $("#mPhc").onchange = e => { DS.set({ phc: e.target.value }); DS.log("Pharmacist", "Centre selected", DS.phc(e.target.value).name); };
    $("#mVoice").onchange = e => DS.set({ voice: e.target.checked });
    $("#mDark").onchange = e => { DS.set({ theme: e.target.checked ? "dark" : "light" }); document.documentElement.dataset.theme = DS.state.theme; };
    $("#mOff").onchange = e => { DS.set({ online: !e.target.checked }); if (!e.target.checked) flush(); };
    const s = $("#mSync"); if (s) s.onclick = flush;
  }
  function toggle(id, label, on) {
    return `<label style="display:flex;align-items:center;justify-content:space-between;padding:10px 2px;border-bottom:1px solid var(--line);font-weight:600;font-size:14px">${label}
      <input type="checkbox" id="${id}" ${on ? "checked" : ""} style="width:44px;height:24px;accent-color:var(--saffron)"></label>`;
  }

  // ---------- QR scanner ----------
  // Box label format: NUVASSA| (old labels: DAWASETU|)<med index>|<batch>|<qty>|<days to expiry>
  function parse(txt) {
    const m = /^(?:DAWASETU|NUVASSA)\|(\d+)\|([A-Z0-9-]+)\|(\d+)\|(\d+)$/.exec((txt || "").trim());
    if (!m || +m[1] >= D.meds.length) return null;
    return { phc: DS.state.phc, med: +m[1], batch: m[2], qty: Math.min(100000, +m[3]), exp: +m[4] };
  }
  function receive(x) {
    if (!x) { DS.toast("Not a Nuvassa box label", "⚠️"); return; }
    if ((DS.state.scanned || []).some(s => s.batch === x.batch && s.phc === x.phc)) { DS.toast("Batch " + x.batch + " already added", "ℹ️"); return; }
    act({ type: "scan", k: "scan" + x.batch, x, label: `${x.qty} × ${D.meds[x.med].name}` });
    if (navigator.vibrate) navigator.vibrate([40, 30, 40]);
  }
  let stream = null, raf = 0;
  function closeScanner() { cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; const s = $("#scanner"); if (s) s.remove(); }
  async function openScanner() {
    const t = T();
    const box = document.createElement("div"); box.className = "scanner"; box.id = "scanner";
    box.innerHTML = `<video playsinline muted></video><div class="frame"></div>
      <div style="position:absolute;top:0;left:0;right:0;padding:calc(18px + env(safe-area-inset-top)) 18px 18px;color:#fff;text-align:center;font-weight:600">${t.scanHint}<div id="scMsg" style="font-size:12px;opacity:.7;margin-top:6px"></div></div>
      <div class="bar2"><button class="btn saffron big" id="scDemo" style="justify-content:center">📦 ${t.simulate}</button><button class="btn ghost" id="scClose" style="justify-content:center;background:rgba(255,255,255,.12);color:#fff;border-color:transparent">✕</button></div>`;
    document.body.appendChild(box);
    $("#scClose").onclick = closeScanner;
    $("#scDemo").onclick = () => {
      const my = mine(); const worst = my.meds[0];
      const batch = "DM" + Math.floor(1000 + Math.random() * 9000);
      closeScanner(); receive(parse(`NUVASSA|${worst.i}|${batch}|${Math.max(100, Math.round(worst.s.rate * 21 / 50) * 50)}|540`));
    };
    const v = box.querySelector("video");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { $("#scMsg").textContent = "Camera not available here. Use the demo box."; return; }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      v.srcObject = stream; await v.play();
      const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true });
      const tick = () => {
        if (!stream) return;
        if (v.readyState >= 2 && window.jsQR) {
          const w = 480, h = Math.round(480 * v.videoHeight / v.videoWidth) || 360; c.width = w; c.height = h;
          g.drawImage(v, 0, 0, w, h);
          const code = jsQR(g.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" });
          if (code && code.data) { closeScanner(); receive(parse(code.data)); return; }
        }
        raf = requestAnimationFrame(tick);
      };
      tick();
    } catch (e) { $("#scMsg").textContent = "Camera permission was not given. Use the demo box."; }
  }

  // ---------- start ----------
  shell(); render();
  DS.on(why => { document.documentElement.dataset.theme = DS.state.theme; render(); });
  if (window.DSAsk) DSAsk.mount(document.body, "phone");
  if (!DS.state.audit.length) DS.log("System", "Nuvassa started", "Palghar · phone app");
  // alert sound and voice when a new plan reaches this centre
  let lastApplied = DS.state.applied;
  DS.on(() => {
    if (DS.state.applied && !lastApplied && DS.state.voice !== false) {
      const my = mine(), t = T();
      if (my.inc[0]) DS.speak(t.transferSpeak(my.inc[0].qty, medName(my.inc[0].med), DS.phc(my.inc[0].from).name), DS.state.lang);
    }
    lastApplied = DS.state.applied;
  });
})();
