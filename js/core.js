/* DawaSetu core: shared state, sync between the laptop and phone views, audit trail, map and chart helpers. */
(function () {
  "use strict";
  const D = window.DS_DATA, G = window.DS_GEO;
  const KEY = "dawasetu-state-v1";
  const def = { scenario: "routine", params: {}, applied: false, confirmed: {}, dispatched: {}, reports: [], audit: [], lang: "en",
                theme: "light", phc: "PHC-25", voice: true, queue: [], online: true, scanned: [] };
  let state = Object.assign({}, def, JSON.parse(localStorage.getItem(KEY) || "{}"));
  const subs = [];
  const bc = "BroadcastChannel" in window ? new BroadcastChannel("dawasetu") : null;
  function save(silent) {
    localStorage.setItem(KEY, JSON.stringify(state));
    if (bc && !silent) bc.postMessage({ t: "state" });
  }
  function set(patch, why) {
    Object.assign(state, patch); save(); subs.forEach(f => f(why || "set"));
  }
  if (bc) bc.onmessage = () => { state = Object.assign({}, def, JSON.parse(localStorage.getItem(KEY) || "{}")); subs.forEach(f => f("remote")); };
  window.addEventListener("storage", e => { if (e.key === KEY) { state = Object.assign({}, def, JSON.parse(e.newValue || "{}")); subs.forEach(f => f("remote")); } });

  // ---------- tamper-evident audit trail: each entry stores the hash of the previous one ----------
  async function sha(s) {
    if (window.crypto && crypto.subtle) {
      const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
      return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, "0")).join("");
    }
    let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return ("00000000" + (h >>> 0).toString(16)).slice(-8).repeat(8);
  }
  async function log(actor, action, detail) {
    const prev = state.audit.length ? state.audit[state.audit.length - 1].hash : "GENESIS";
    const e = { ts: new Date().toISOString(), actor, action, detail, prev };
    e.hash = await sha(JSON.stringify(e));
    state.audit.push(e); save(); subs.forEach(f => f("audit"));
  }
  async function verify() {
    let prev = "GENESIS";
    for (const e of state.audit) {
      const { hash, ...rest } = e;
      if (e.prev !== prev || (await sha(JSON.stringify(rest))) !== hash) return false;
      prev = hash;
    }
    return true;
  }

  // ---------- engine results cache ----------
  let cache = { key: "", res: null };
  function scenarios() { return window.DSScenarios.build(D); }
  // symptom -> medicines whose demand rises (used by ASHA reports and the what-if outbreak builder)
  const SYMPTOM_MEDS = { diarrhoea: ["ORS", "Zinc"], fever: ["Paracetamol"], malaria: ["Malaria ACT", "Paracetamol"], snake: ["Anti-Snake"] };
  function scenario() {
    const base = scenarios().find(s => s.id === state.scenario) || scenarios()[0];
    const sc = Object.assign({}, base, { multipliers: (base.multipliers || []).slice() });
    const extra = (state.custom ? [state.custom] : []).concat(state.reports || []);
    for (const x of extra) {
      const ids = D.phcs.filter(p => p.taluka === x.taluka || p.id === x.phc).map(p => p.id);
      const medIdx = (SYMPTOM_MEDS[x.symptom] || []).map(n => D.meds.findIndex(m => m.name.startsWith(n)));
      sc.multipliers.push({ phcIds: ids, medIdx, factor: x.factor || 2.5 });
    }
    return sc;
  }
  function result() {
    const sc = state.scanned || [];
    const key = state.scenario + JSON.stringify(state.params) + JSON.stringify(state.custom || null) + JSON.stringify(state.reports || []) + (state.stockOverride ? "csv" + (state.csvStamp || "") : "") + sc.length;
    if (cache.key !== key) {
      let stock = state.stockOverride || D.stock;
      if (sc.length) { // stock received by scanning a box QR code is added on top
        stock = JSON.parse(JSON.stringify(stock));
        for (const x of sc) if (stock[x.phc] && stock[x.phc][x.med]) stock[x.phc][x.med].push({ batch: x.batch, qty: x.qty, exp: x.exp });
      }
      cache = { key, res: window.DSEngine.run(stock === D.stock ? D : Object.assign({}, D, { stock }), scenario(), state.params) };
    }
    return cache.res;
  }
  const phc = id => D.phcs.find(p => p.id === id);
  const fmt = n => Math.round(n).toLocaleString("en-IN");
  const rs = n => "₹" + (n >= 1e7 ? (n / 1e7).toFixed(2) + " Cr" : n >= 1e5 ? (n / 1e5).toFixed(2) + " L" : fmt(n));
  const tkey = t => t.med + ":" + t.from + ">" + t.to;

  // ---------- map projection (equirectangular, scaled for latitude) ----------
  const LAT0 = 22, K = Math.cos(LAT0 * Math.PI / 180);
  const proj = (lon, lat) => [lon * K * 10, -lat * 10];
  function pathOf(geom) {
    const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
    let d = "";
    for (const poly of polys) for (const ring of poly) {
      ring.forEach((c, i) => { const [x, y] = proj(c[0], c[1]); d += (i ? "L" : "M") + x.toFixed(2) + " " + y.toFixed(2); });
      d += "Z";
    }
    return d;
  }
  function bboxOf(geom, pad) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
    for (const poly of polys) for (const c of poly[0]) { const [x, y] = proj(c[0], c[1]); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const p = pad || 0; return [x0 - p * (x1 - x0), y0 - p * (y1 - y0), (x1 - x0) * (1 + 2 * p), (y1 - y0) * (1 + 2 * p)];
  }
  function animateViewBox(svg, to, ms) {
    const from = svg.getAttribute("viewBox").split(" ").map(Number);
    const t0 = performance.now();
    return new Promise(res => {
      function step(t) {
        const k = Math.max(0, Math.min(1, (t - t0) / ms)), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        svg.setAttribute("viewBox", from.map((f, i) => f + (to[i] - f) * e).join(" "));
        if (k < 1) requestAnimationFrame(step); else res();
      }
      requestAnimationFrame(step);
    });
  }
  // curved arc between two points (for transfers)
  function arcPath(a, b, bend) {
    const [x1, y1] = proj(a.lon, a.lat), [x2, y2] = proj(b.lon, b.lat);
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
    const k = bend || .25;
    return `M${x1} ${y1} Q${mx - dy * k} ${my + dx * k} ${x2} ${y2}`;
  }
  // animated number
  function countTo(el, to, ms, f) {
    const from = parseFloat(el.dataset.v || 0), t0 = performance.now(); el.dataset.v = to;
    (function step(t) {
      const k = Math.max(0, Math.min(1, (t - t0) / (ms || 900))), e = 1 - Math.pow(1 - k, 3);
      el.textContent = (f || fmt)(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
    clearTimeout(el._ct); el._ct = setTimeout(() => { el.textContent = (f || fmt)(to); }, (ms || 900) + 150); // final value even if animation frames are paused
  }
  function toast(msg, icon) {
    let t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; document.body.appendChild(t); }
    t.innerHTML = (icon || "✓") + " " + msg; t.classList.add("on");
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 2600);
  }
  // voice (Web Speech API) for alerts in en / hi / mr
  function speak(text, lang) {
    if (!("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    const want = lang === "hi" ? "hi-IN" : lang === "mr" ? "mr-IN" : "en-IN";
    const vs = speechSynthesis.getVoices();
    u.voice = vs.find(v => v.lang === want) || vs.find(v => lang === "mr" && v.lang === "hi-IN") || vs.find(v => v.lang.startsWith("en-IN")) || null;
    u.lang = u.voice ? u.voice.lang : want; u.rate = .95;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }
  document.documentElement.dataset.theme = state.theme;
  window.DS = { D, G, get state() { return state; }, set, save, on: f => subs.push(f), log, verify, result, scenario, scenarios,
                phc, fmt, rs, tkey, SYMPTOM_MEDS, proj, pathOf, bboxOf, animateViewBox, arcPath, countTo, toast, speak };
})();
