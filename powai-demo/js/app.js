/* DawaSetu Public + DawaSetu Partner demo. Plain JavaScript, no build step. All data synthetic (see data.js). */
(function () {
  const { HOME, MEDS, PHARMACIES, JAK, STOCK, DEMO_CITIZEN } = window.DSP_DATA;
  const Q = new URLSearchParams(location.search);
  const VIEW = Q.get("view") || "citizen";
  const INFRAME = Q.get("inframe") === "1";
  const EMBED = Q.get("embed") === "1";
  const T0 = Date.now();
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const medById = Object.fromEntries(MEDS.map((m) => [m.id, m]));
  const phById = Object.fromEntries(PHARMACIES.map((p) => [p.id, p]));
  const rupee = (n) => "₹" + Number(n).toLocaleString("en-IN");

  /* ---------------- Shared state (localStorage, synced across tabs and the showcase frames) ---------------- */
  const KEY = "dsp-demo-v1", ALIVE = "dsp-partner-alive";
  const fresh = () => ({ overrides: {}, touched: {}, reservations: [], user: null, partner: "DSP-001", strikes: {} });
  let S;
  const load = () => { try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { S = fresh(); } };
  load();
  let bc = null; try { bc = new BroadcastChannel("dsp-demo"); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (bc) bc.postMessage("sync"); };
  const onSync = () => { load(); rerender(); };
  window.addEventListener("storage", (e) => { if (e.key === KEY) onSync(); });
  if (bc) bc.onmessage = onSync;

  /* ---------------- Stock helpers ---------------- */
  const baseTs = (pid, mid) => T0 - STOCK[pid][mid].mins * 60000;
  function stockOf(pid, mid) {
    const o = S.overrides[pid] && S.overrides[pid][mid];
    const b = STOCK[pid][mid];
    const touched = S.touched[pid] || 0;
    const ts = Math.max(o ? o.ts : baseTs(pid, mid), touched);
    return { s: o ? o.s : b.s, ts };
  }
  function lastUpdate(pid) { return Math.max(...MEDS.map((m) => stockOf(pid, m.id).ts)); }
  const isStale = (pid) => Date.now() - lastUpdate(pid) > 24 * 3600e3;
  function ago(ts) {
    const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    if (m < 1) return "just now"; if (m < 60) return m + " min ago";
    const h = Math.round(m / 60); if (h < 24) return h + (h === 1 ? " hour ago" : " hours ago");
    const d = Math.round(h / 24); return d + (d === 1 ? " day ago" : " days ago");
  }
  function km(a, b) {
    const R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lng - a.lng) * r;
    const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  const dist = (p) => km(HOME, p);
  const LBL = { in: "In stock", low: "Low stock", out: "Out of stock", stale: "Not updated today" };
  const COL = { in: "#2FA37A", low: "#E9A800", out: "#E5484D", stale: "#8A97AD", none: "#0E8F7E" };
  const statusFor = (pid, mid) => (isStale(pid) ? "stale" : stockOf(pid, mid).s);
  const tag = (s) => `<span class="tag ${s}"><span class="d"></span>${LBL[s]}</span>`;
  const badge = () => `<img src="img/verified-badge.svg" alt="Verified" title="DawaSetu Verified: drug licence checked, registered pharmacist (HPR) on duty, shop visited">`;

  /* ---------------- Shell ---------------- */
  const ICON = {
    search: '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    pin: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  };
  function topbar() {
    const logo = VIEW === "partner" ? "img/dawasetu-partner.svg" : "img/dawasetu-public.svg";
    const u = S.user;
    return `<header class="top">
      <img class="logo" src="${logo}" alt="DawaSetu">
      ${EMBED || INFRAME ? "" : `<nav class="tabs">
        <button data-go="citizen" class="${VIEW === "citizen" ? "on" : ""}"><span class="dot" style="background:var(--teal)"></span>Citizen app</button>
        <button data-go="partner" class="${VIEW === "partner" ? "on" : ""}"><span class="dot" style="background:var(--clay)"></span>DawaSetu Partner</button>
        <button data-go="showcase" class="${VIEW === "showcase" ? "on" : ""}"><span class="dot" style="background:var(--navy)"></span>Side by side</button>
      </nav>`}
      <div class="sp"></div>
      ${INFRAME ? "" : `<span class="synth">Synthetic demo data</span>`}
      ${VIEW === "citizen" ? (u
        ? `<button class="who" id="me"><span class="nm">${esc(u.name.split(" ")[0])}</span><span class="av">${esc(u.name[0])}</span></button>`
        : `<button class="btn sec sm" id="login">Sign in with ABHA</button>`) : ""}
      ${VIEW === "partner" && !EMBED ? `<button class="btn ghost sm" id="reset" title="Clear demo reservations and stock edits">Reset demo</button>` : ""}
    </header>`;
  }

  const root = document.getElementById("root");
  if (INFRAME) document.body.classList.add("inframe");

  function bindTop() {
    root.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => { location.search = "?view=" + b.dataset.go; }));
    const l = $("#login"); if (l) l.onclick = () => abhaLogin();
    const me = $("#me"); if (me) me.onclick = () => profile();
    const r = $("#reset"); if (r) r.onclick = () => { if (confirm("Reset the demo? This clears demo reservations, stock edits and the demo sign-in.")) { S = fresh(); save(); location.reload(); } };
  }

  /* ================================================================ CITIZEN ================================================================ */
  let selMed = null, selPh = null, sortBy = "near", map = null, layer = null, markers = {};

  function citizen() {
    root.innerHTML = topbar() + `<main class="citizen">
      <section class="side">
        <div class="hero">
          <h1>Find your medicine before you leave home</h1>
          <p>Live stock at pharmacies DawaSetu has checked and signed up.</p>
          <div class="search">${ICON.search}
            <input id="q" autocomplete="off" placeholder="Search a medicine, e.g. Dolo 650, ORS, inhaler" aria-label="Search medicine">
            <button class="clr hidden" id="clr" aria-label="Clear">×</button>
            <div class="sugg hidden" id="sugg"></div>
          </div>
          <div class="chips" id="chips"></div>
          <div class="loc">${ICON.pin} Near <b>${esc(HOME.name)}</b> · ${PHARMACIES.length} verified pharmacies within 5 km</div>
        </div>
        <div class="list" id="list"></div>
      </section>
      <section class="mapwrap">
        <div id="map"></div>
        <div class="mapoff" id="mapoff"></div>
        <div class="maptitle"><b>Powai · Andheri East</b>Pilot area, Mumbai</div>
        <div class="legend" id="legend"></div>
      </section>
    </main>`;
    bindTop();
    initMap();
    const q = $("#q"), sugg = $("#sugg"), clr = $("#clr");
    let act = 0, items = [];
    const draw = () => {
      const v = q.value.trim().toLowerCase();
      clr.classList.toggle("hidden", !v);
      if (!v) { sugg.classList.add("hidden"); return; }
      items = MEDS.filter((m) => m.name.toLowerCase().includes(v) || m.words.some((w) => w.includes(v))).slice(0, 8);
      act = 0;
      sugg.innerHTML = items.length ? items.map((m, i) => `<button data-m="${m.id}" class="${i === act ? "act" : ""}"><div><div class="n">${esc(m.name)}</div><div class="f">${esc(m.form)}${m.rx ? " · Prescription needed" : ""}</div></div></button>`).join("")
        : `<div class="empty" style="padding:16px">No match yet. Try the generic name.</div>`;
      sugg.classList.remove("hidden");
      sugg.querySelectorAll("[data-m]").forEach((b) => (b.onmousedown = (e) => { e.preventDefault(); choose(b.dataset.m); }));
    };
    q.oninput = draw;
    q.onkeydown = (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); act = (act + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; sugg.querySelectorAll("button").forEach((b, i) => b.classList.toggle("act", i === act)); }
      if (e.key === "Enter" && items[act]) choose(items[act].id);
      if (e.key === "Escape") sugg.classList.add("hidden");
    };
    q.onblur = () => setTimeout(() => sugg.classList.add("hidden"), 120);
    clr.onclick = () => { q.value = ""; selMed = null; draw(); renderList(); renderMap(); q.focus(); };
    function choose(id) { selMed = id; selPh = null; q.value = medById[id].name; sugg.classList.add("hidden"); clr.classList.remove("hidden"); renderChips(); renderList(); renderMap(true); }
    window.__choose = choose;
    renderChips(); renderList(); renderMap();
    if (Q.get("med") && medById[Q.get("med")]) choose(Q.get("med"));
  }

  function renderChips() {
    const quick = ["paracetamol-650", "ors", "azithromycin-500", "insulin-glargine", "salbutamol-inhaler", "metformin-500"];
    $("#chips").innerHTML = quick.map((id) => `<button class="chip ${selMed === id ? "on" : ""}" data-c="${id}">${esc(medById[id].name.replace(/ \d.*$/, "").replace("(WHO formula)", ""))}</button>`).join("");
    root.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => window.__choose(b.dataset.c)));
  }

  function rankedFor(mid) {
    const order = { in: 0, low: 1, stale: 2, out: 3 };
    return PHARMACIES.map((p) => ({ p, s: statusFor(p.id, mid), d: dist(p) }))
      .sort((a, b) => sortBy === "stock" ? order[a.s] - order[b.s] || a.d - b.d : (a.s === "out") - (b.s === "out") || a.d - b.d);
  }

  function renderList() {
    const L = $("#list"); if (!L) return;
    if (!selMed) {
      const near = PHARMACIES.map((p) => ({ p, d: dist(p) })).sort((a, b) => a.d - b.d);
      L.innerHTML = `<div class="howto">
          <div class="s"><span class="n">1</span><div><b>Search your medicine</b><span>By brand or generic name. We also show the cheaper generic.</span></div></div>
          <div class="s"><span class="n">2</span><div><b>See who has it, right now</b><span>Only verified pharmacies, with the time of their last stock update.</span></div></div>
          <div class="s"><span class="n">3</span><div><b>Reserve and pick up</b><span>The pharmacy holds it for 2 hours. You pay at the counter.</span></div></div>
        </div>
        <div class="summary"><b style="color:var(--text)">Verified pharmacies near you</b></div>
        ${near.map(({ p, d }) => phRow(p, d, null)).join("")}`;
    } else {
      const m = medById[selMed], rows = rankedFor(selMed);
      const nIn = rows.filter((r) => r.s === "in" || r.s === "low").length;
      const save = m.jak ? Math.round((1 - m.jak / m.mrp) * 100) : 0;
      L.innerHTML = `${m.emergency ? `<div class="emer"><b>Is this an emergency? Call 108 now.</b>For a severe allergic reaction, go to the nearest hospital emergency. Pharmacy stock below may change, so call before you go. Nearest 24-hour hospital emergencies: Hiranandani Hospital, Powai; Seven Hills Hospital, Marol.</div>` : ""}
        <div class="medcard"><h3>${esc(m.name)}</h3><div class="muted" style="font-size:13px">${esc(m.form)}</div>
          <div class="meta">${m.rx ? `<span class="tag rx">℞ Prescription needed at the counter</span>` : `<span class="tag otc">No prescription needed</span>`}<span class="tag stale">MRP about ${rupee(m.mrp)}</span></div>
          ${m.jak ? `<div class="save">💡 Generic at a Jan Aushadhi Kendra: about <b>${rupee(m.jak)}</b>, ${save}% less. Ask your doctor whether the generic is right for you.</div>` : ""}
        </div>
        <div class="summary"><span><b style="color:var(--text)">${nIn}</b> of ${rows.length} nearby pharmacies have it</span><span class="sp"></span>
          <select id="sort"><option value="near" ${sortBy === "near" ? "selected" : ""}>Nearest first</option><option value="stock" ${sortBy === "stock" ? "selected" : ""}>Best stock first</option></select></div>
        ${rows.map(({ p, s, d }) => phRow(p, d, s)).join("")}
        ${JAK.map((j) => `<div class="ph" style="cursor:default;border-style:dashed"><div><div class="nm">${esc(j.name)}</div><div class="sub">Government generic store · ${esc(j.hours)} · not a DawaSetu partner yet, call to check</div></div><div class="rt"><div class="km">${km(HOME, j).toFixed(1)} km</div></div></div>`).join("")}
        <div class="faint" style="font-size:12px;margin:12px 8px">Stock is what each pharmacy last told DawaSetu. Pharmacies that haven't updated in 24 hours are shown as "Not updated today". Synthetic demo data.</div>`;
      const so = $("#sort"); if (so) so.onchange = () => { sortBy = so.value; renderList(); };
    }
    L.querySelectorAll("[data-ph]").forEach((el) => (el.onclick = (e) => {
      if (e.target.closest("[data-res]") || e.target.closest("[data-call]")) return;
      selPh = el.dataset.ph; L.querySelectorAll(".ph").forEach((x) => x.classList.toggle("sel", x === el)); focusPh(selPh);
    }));
    L.querySelectorAll("[data-res]").forEach((b) => (b.onclick = () => reserve(b.dataset.res, selMed)));
  }

  function phRow(p, d, s) {
    const stale = isStale(p.id);
    const canRes = s && (s === "in" || s === "low");
    return `<div class="ph ${selPh === p.id ? "sel" : ""}" data-ph="${p.id}" style="${s === "out" ? "opacity:.6" : ""}">
      <div><div class="nm">${esc(p.name)} ${badge()}</div><div class="sub">${esc(p.area)} · ${esc(p.hours)}${p.delivery ? " · Delivers" : ""}</div></div>
      <div class="rt"><div class="km">${d.toFixed(1)} km</div>${Math.max(2, Math.round(d * 13))} min walk</div>
      <div class="row">${s ? tag(s) : ""}<span class="faint" style="font-size:12px">${stale ? "Last update " + ago(lastUpdate(p.id)) + ", call first" : "Updated " + ago(s ? stockOf(p.id, selMed).ts : lastUpdate(p.id))}</span><span class="sp"></span>
      <button class="btn sec sm" data-call="${p.id}" aria-label="Call ${esc(p.name)}">📞 Call</button>${canRes ? `<button class="btn pri sm" data-res="${p.id}">Reserve</button>` : ""}</div>
    </div>`;
  }

  /* ---------------- Map ---------------- */
  function initMap() {
    if (!window.L) { $("#mapoff").innerHTML = "<div><b>Map needs an internet connection</b><br>The list on the left works offline.</div>"; return; }
    map = L.map("map", { zoomControl: false, attributionControl: true }).setView([HOME.lat - 0.012, HOME.lng + 0.004], 14);
    L.control.zoom({ position: "topright" }).addTo(map);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, className: "soft-tiles", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    L.marker([HOME.lat, HOME.lng], { icon: L.divIcon({ className: "", html: '<div class="homepin"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }) })
      .addTo(map).bindTooltip("You · " + HOME.name, { direction: "top", offset: [0, -10] });
    JAK.forEach((j) => L.marker([j.lat, j.lng], { icon: L.divIcon({ className: "", html: '<div class="jakpin">JA</div>', iconSize: [26, 26], iconAnchor: [13, 13] }) })
      .addTo(map).bindPopup(`<div class="pop"><h4>${esc(j.name)}</h4><div class="muted">Government generic medicine store · ${esc(j.hours)}</div><div class="r"><span>Not a DawaSetu partner yet</span></div></div>`));
    layer = L.layerGroup().addTo(map);
    map.fitBounds(L.latLngBounds(PHARMACIES.map((p) => [p.lat, p.lng]).concat([[HOME.lat, HOME.lng]])).pad(0.05));
  }
  function renderMap(fit) {
    const lg = $("#legend");
    if (lg) lg.innerHTML = selMed
      ? `<span><i style="background:${COL.in}"></i>In stock</span><span><i style="background:${COL.low}"></i>Low</span><span><i style="background:${COL.out}"></i>Out</span><span><i style="background:${COL.stale}"></i>Not updated today</span><span><i style="background:var(--navy)"></i>You</span>`
      : `<span><i style="background:${COL.none}"></i>DawaSetu Verified pharmacy</span><span><i style="background:#fff;border:2px solid var(--saffron-d);border-radius:3px"></i>Jan Aushadhi</span><span><i style="background:var(--navy)"></i>You</span>`;
    if (!map) return;
    layer.clearLayers(); markers = {};
    const pts = [];
    PHARMACIES.forEach((p) => {
      const s = selMed ? statusFor(p.id, selMed) : "none";
      const big = selPh === p.id;
      const html = `<div class="pin ${big ? "big" : ""}" style="background:${COL[s]}"><span>${s === "none" ? "✓" : s === "in" ? "✓" : s === "low" ? "!" : s === "out" ? "×" : "?"}</span></div>`;
      const mk = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: "", html, iconSize: big ? [38, 38] : [30, 30], iconAnchor: big ? [19, 38] : [15, 30], popupAnchor: [0, -28] }), zIndexOffset: s === "in" ? 500 : s === "low" ? 300 : 0 });
      mk.bindPopup(() => popupHtml(p));
      mk.on("popupopen", () => { const b = document.querySelector(".leaflet-popup [data-pres]"); if (b) b.onclick = () => reserve(p.id, selMed); });
      mk.addTo(layer); markers[p.id] = mk;
      if (s === "in" || s === "low" || s === "none") pts.push([p.lat, p.lng]);
    });
    if (fit && pts.length) map.flyToBounds(L.latLngBounds(pts.concat([[HOME.lat, HOME.lng]])).pad(0.12), { duration: 0.8 });
  }
  function popupHtml(p) {
    const s = selMed ? statusFor(p.id, selMed) : null;
    const can = s === "in" || s === "low";
    return `<div class="pop"><h4>${esc(p.name)} ${badge()}</h4><div class="muted">${esc(p.area)} · ${dist(p).toFixed(1)} km · ${esc(p.hours)}</div>
      ${s ? `<div style="margin-top:8px">${tag(s)} <span class="faint" style="font-size:12px">${esc(medById[selMed].name)}</span></div>` : ""}
      <div class="r"><span>Pharmacist</span><b>${esc(p.pharmacist)}</b></div>
      <div class="r"><span>Stock updated</span><b>${ago(s ? stockOf(p.id, selMed).ts : lastUpdate(p.id))}</b></div>
      <div class="r"><span>Verified on</span><b>${esc(p.verifiedOn)}</b></div>
      ${can ? `<button class="btn pri" data-pres="1">Reserve for pickup</button>` : !selMed ? `<div class="faint" style="font-size:12px;margin-top:8px">Search a medicine to see this pharmacy's stock.</div>` : ""}
      <button class="btn sec" data-call="${p.id}" style="margin-top:6px">📞 Call ${esc(p.phone)}</button></div>`;
  }
  function focusPh(pid) {
    renderMap();
    const p = phById[pid];
    if (map && markers[pid]) { map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 15), { duration: 0.6 }); setTimeout(() => markers[pid].openPopup(), 650); }
  }

  /* ---------------- Call the pharmacy ----------------
     Demo numbers are made up and could belong to real people, so the demo never dials them.
     In the pilot, set REAL_CALLS = true: partner numbers are verified at onboarding (playbook P2). */
  const REAL_CALLS = false;
  function callPharmacy(pid) {
    const p = phById[pid]; if (!p) return;
    const num = p.phone.replace(/ /g, "");
    if (REAL_CALLS) { location.href = "tel:" + num; return; }
    S.calls = S.calls || {}; S.calls[pid] = (S.calls[pid] || 0) + 1; save();
    modal("Call the pharmacy", `
      <div class="res"><div class="t"><span>${esc(p.name)} ${badge().replace("<img", '<img style="width:16px;vertical-align:-3px"')}</span><span class="faint" style="font-weight:500">${dist(p).toFixed(1)} km</span></div>
        <div class="s">${esc(p.area)} · ${esc(p.hours)} · Pharmacist ${esc(p.pharmacist)}</div></div>
      <div class="ticket"><div class="faint" style="font-size:12px;letter-spacing:.1em;text-transform:uppercase">Verified phone number</div><div class="code" style="font-size:30px;letter-spacing:.04em">${esc(p.phone)}</div>
        <div class="status-line">📞 In the real app, tapping Call dials the pharmacy directly from your phone.</div></div>
      <div class="hint">Demo: this number is made up, so we don't dial it. Ask the pharmacist to hold the medicine, or reserve it here and get a pickup code.</div>
      <button class="btn ghost full" id="cc">Close</button>`, (w, close) => { $("#cc", w).onclick = close; });
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-call]"); if (b) { e.preventDefault(); e.stopPropagation(); callPharmacy(b.dataset.call); } }, true);

  /* ---------------- Modal helpers ---------------- */
  function modal(title, body, onMount) {
    const w = document.createElement("div");
    w.className = "scrim";
    w.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="hd"><h2>${title}</h2><button class="x" aria-label="Close">×</button></div><div class="bd">${body}</div></div>`;
    document.body.appendChild(w);
    const close = () => w.remove();
    $(".x", w).onclick = close;
    w.onclick = (e) => { if (e.target === w) close(); };
    if (onMount) onMount(w, close);
    return { w, close, set: (t, b, m) => { $("h2", w).innerHTML = t; $(".bd", w).innerHTML = b; if (m) m(w, close); } };
  }
  function toast(html) {
    const t = document.createElement("div"); t.className = "toast"; t.innerHTML = html; document.body.appendChild(t);
    setTimeout(() => t.remove(), 3400);
  }

  /* ---------------- Mock ABHA sign-in (ABDM-style, DPDP consent) ---------------- */
  function abhaLogin(then) {
    let mode = "abha";
    const head = `<div class="abha-h"><div class="lg">ABHA</div><div><b>Ayushman Bharat Health Account</b><small>Mock of ABDM sign-in for the demo. No real ABDM call is made.</small></div></div>`;
    const step1 = () => `${head}
      <div class="seg"><button data-m="abha" class="${mode === "abha" ? "on" : ""}">ABHA number</button><button data-m="addr" class="${mode === "addr" ? "on" : ""}">ABHA address</button><button data-m="mob" class="${mode === "mob" ? "on" : ""}">Mobile</button></div>
      <div class="field"><label>${mode === "abha" ? "14-digit ABHA number" : mode === "addr" ? "ABHA address" : "Mobile number linked to ABHA"}</label>
        <input id="abid" inputmode="${mode === "addr" ? "email" : "numeric"}" value="${mode === "abha" ? DEMO_CITIZEN.abha : mode === "addr" ? DEMO_CITIZEN.address : "98XXXXX241"}"></div>
      <button class="btn pri full" id="otp">Send OTP</button>
      <div class="hint">You only need ABHA to reserve. Searching works without signing in. Don't have ABHA? It's free to create on the official ABDM site.</div>`;
    const m = modal("Sign in with ABHA", step1(), mount1);
    function mount1(w) {
      w.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => { mode = b.dataset.m; m.set("Sign in with ABHA", step1(), mount1); }));
      $("#otp", w).onclick = () => {
        const v = $("#abid", w).value.trim();
        if (mode === "abha" && v.replace(/\D/g, "").length !== 14) { $("#abid", w).style.borderColor = "var(--out)"; return; }
        m.set("Enter the OTP", `${head}<p class="muted" style="margin-top:0">We sent a 6-digit code to the mobile linked to your ABHA, ${esc(DEMO_CITIZEN.phone)}.</p>
          <div class="otp">${[0, 1, 2, 3, 4, 5].map(() => `<input maxlength="1" inputmode="numeric">`).join("")}</div>
          <button class="btn pri full" id="ver" disabled>Verify</button>
          <div class="hint"><b>Demo:</b> type any 6 digits, or <a href="#" id="fill">fill 123456</a>. In the real product the OTP comes from the ABDM gateway.</div>`, mount2);
      };
    }
    function mount2(w) {
      const ins = [...w.querySelectorAll(".otp input")], ver = $("#ver", w);
      const chk = () => (ver.disabled = !ins.every((i) => /\d/.test(i.value)));
      ins.forEach((i, k) => { i.oninput = () => { i.value = i.value.replace(/\D/g, ""); if (i.value && ins[k + 1]) ins[k + 1].focus(); chk(); }; i.onkeydown = (e) => { if (e.key === "Backspace" && !i.value && ins[k - 1]) ins[k - 1].focus(); }; });
      ins[0].focus();
      $("#fill", w).onclick = (e) => { e.preventDefault(); "123456".split("").forEach((d, k) => (ins[k].value = d)); chk(); };
      ver.onclick = () => m.set("Allow DawaSetu to use your details?", `
        <div class="consent">
          <div class="ci"><span>🎯</span><div><b>Purpose</b>Reserve medicines at partner pharmacies and keep your reservation history</div></div>
          <div class="ci"><span>👤</span><div><b>Shared with DawaSetu</b>Name, ABHA address, year of birth, masked mobile number</div></div>
          <div class="ci"><span>🚫</span><div><b>Not shared</b>Health records, prescriptions, diagnoses, Aadhaar number</div></div>
          <div class="ci"><span>⏳</span><div><b>Valid for</b>6 months, or until you withdraw it (Profile → Withdraw consent)</div></div>
          <div class="ci"><span>🏢</span><div><b>Data fiduciary</b>DawaSetu (demo). Grievance officer: grievance@dawasetu.example</div></div>
        </div>
        <label class="check"><input type="checkbox" id="ok"> I give consent for this purpose under the Digital Personal Data Protection Act, 2023. I can withdraw it at any time.</label>
        <button class="btn pri full" id="allow" disabled>Allow and continue</button>
        <button class="btn ghost full" id="deny">Don't allow</button>`, (w2, close) => {
        $("#ok", w2).onchange = (e) => ($("#allow", w2).disabled = !e.target.checked);
        $("#deny", w2).onclick = () => { close(); toast("No problem. You can still search; reserving needs sign-in."); };
        $("#allow", w2).onclick = () => {
          S.user = Object.assign({}, DEMO_CITIZEN, { consentAt: Date.now() }); save(); close();
          toast(`Signed in with ABHA as <b>${esc(DEMO_CITIZEN.name)}</b>`);
          rerender(); if (then) then();
        };
      });
    }
  }
  function profile() {
    const u = S.user; if (!u) return;
    const mine = S.reservations.filter((r) => r.abha === u.abha).sort((a, b) => b.ts - a.ts);
    modal("My DawaSetu", `
      <div class="abha-h"><div class="lg">${esc(u.name[0])}</div><div><b>${esc(u.name)}</b><small>ABHA ${esc(u.abha)} · ${esc(u.address)}</small><small>Consent given ${ago(u.consentAt)}, valid 6 months</small></div></div>
      <b style="display:block;margin:6px 0 8px">My reservations</b>
      ${mine.length ? mine.map(resCard).join("") : `<div class="muted" style="margin-bottom:10px">No reservations yet.</div>`}
      <button class="btn sec full" id="wd">Withdraw consent and sign out</button>`, (w, close) => {
      $("#wd", w).onclick = () => { S.user = null; save(); close(); toast("Consent withdrawn. Your details are deleted from DawaSetu (demo)."); rerender(); };
      w.querySelectorAll("[data-na]").forEach((b) => (b.onclick = () => { markNA(b.dataset.na); close(); profile(); }));
    });
  }
  const RS = { pending: ["Waiting for the pharmacy", "low"], accepted: ["Ready for pickup", "in"], collected: ["Collected", "stale"], declined: ["Pharmacy couldn't fulfil", "out"], expired: ["Hold expired", "stale"], notavail: ["Reported: not available", "out"] };
  function resCard(r) {
    const p = phById[r.pid], m = medById[r.mid], st = RS[r.status];
    return `<div class="res"><div class="t"><span>${esc(m.name)} × ${r.qty}</span><span class="tag ${st[1]}">${st[0]}</span></div>
      <div class="s">${esc(p.name)} · code <b>${r.code}</b> · ${ago(r.ts)}${r.status === "accepted" ? " · hold until " + new Date((r.acceptedAt || r.ts) + 2 * 3600e3).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : ""}</div>
      ${r.status === "accepted" ? `<button class="btn ghost sm" data-na="${r.id}" style="padding-left:0;color:var(--out)">Medicine wasn't there at the counter</button>` : ""}</div>`;
  }
  function markNA(id) {
    const r = S.reservations.find((x) => x.id === id); if (!r) return;
    r.status = "notavail"; S.strikes[r.pid] = (S.strikes[r.pid] || 0) + 1;
    S.overrides[r.pid] = S.overrides[r.pid] || {}; S.overrides[r.pid][r.mid] = { s: "out", ts: Date.now() };
    save(); toast("Thanks. We've told the pharmacy and marked it out of stock. Showing other pharmacies."); rerender();
  }

  /* ---------------- Reservation ---------------- */
  function reserve(pid, mid) {
    if (!mid) return;
    if (!S.user) { abhaLogin(() => reserve(pid, mid)); return; }
    const p = phById[pid], m = medById[mid], st = statusFor(pid, mid);
    let qty = 1; const max = st === "low" ? 2 : 5;
    const body = () => `
      <div class="res" style="background:var(--card2)"><div class="t"><span>${esc(m.name)}</span>${tag(st)}</div><div class="s">${esc(m.form)} · MRP about ${rupee(m.mrp)} each</div></div>
      <div class="res"><div class="t"><span>${esc(p.name)} ${badge().replace("<img", '<img style="width:16px;vertical-align:-3px"')}</span><span class="faint" style="font-weight:500">${dist(p).toFixed(1)} km</span></div><div class="s">${esc(p.area)} · ${esc(p.hours)}</div></div>
      <div class="field"><label>Quantity</label><div class="qty"><button id="mi">−</button><span class="v" id="qv">${qty}</span><button id="pl">+</button><span class="muted" style="font-size:13px">${m.form.split("·")[1] ? esc(m.form.split("·")[1].trim()) + " each" : ""}</span></div></div>
      ${m.rx ? `<div class="hint">℞ Bring your prescription. The pharmacist must check it before selling.</div>` : ""}
      <div class="hint">The pharmacy holds it for <b>2 hours</b> once it accepts. You pay at the counter. DawaSetu never charges you.</div>
      <button class="btn pri full" id="go">Reserve</button>`;
    const mm = modal("Reserve for pickup", body(), mount);
    function mount(w) {
      $("#mi", w).onclick = () => { qty = Math.max(1, qty - 1); $("#qv", w).textContent = qty; };
      $("#pl", w).onclick = () => { qty = Math.min(max, qty + 1); $("#qv", w).textContent = qty; };
      $("#go", w).onclick = () => {
        const r = { id: "R" + Date.now(), code: Math.random().toString(36).slice(2, 6).toUpperCase().replace(/[01OI]/g, "7"), pid, mid, qty, ts: Date.now(), status: "pending", abha: S.user.abha, name: S.user.name };
        S.reservations.push(r); save();
        waitTicket(mm, r.id);
      };
    }
  }
  function waitTicket(mm, id) {
    const draw = () => {
      const r = S.reservations.find((x) => x.id === id); if (!r) return;
      const p = phById[r.pid];
      const done = r.status !== "pending";
      mm.set(done ? (r.status === "accepted" ? "Ready for pickup" : "Reservation update") : "Reservation sent", `
        <div class="ticket"><div class="faint" style="font-size:12px;letter-spacing:.1em;text-transform:uppercase">Show this code at the counter</div><div class="code">${r.code}</div>
          <div class="status-line">${r.status === "pending" ? `<span class="spin"></span> Waiting for ${esc(p.name)} to accept` : r.status === "accepted" ? `✅ Accepted · held until ${new Date((r.acceptedAt || Date.now()) + 2 * 3600e3).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}` : r.status === "declined" ? `❌ ${esc(p.name)} can't fulfil it` : "Collected. Get well soon!"}</div></div>
        ${r.status === "pending" ? `<div class="hint">Pharmacies accept within 15 minutes, or we cancel and suggest another one. ${partnerAlive() ? "Open the DawaSetu Partner screen to accept it." : "(Demo: it will be accepted automatically in a few seconds.)"}</div>` : ""}
        ${r.status === "declined" ? `<button class="btn pri full" id="other">See other pharmacies</button>` : ""}
        ${r.status === "accepted" ? `<a class="btn sec full" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}">Directions</a>` : ""}
        <button class="btn sec full" data-call="${p.id}">📞 Call ${esc(p.name)}</button>
        <button class="btn ghost full" id="cl">Close</button>`, (w, close) => {
        $("#cl", w).onclick = close;
        const o = $("#other", w); if (o) o.onclick = () => { close(); sortBy = "stock"; renderList(); };
      });
    };
    draw();
    const iv = setInterval(() => { if (!document.body.contains(mm.w)) return clearInterval(iv); load(); draw(); const r = S.reservations.find((x) => x.id === id); if (r && r.status !== "pending") { clearInterval(iv); renderList(); renderMap(); } }, 800);
    if (!partnerAlive()) setTimeout(() => { load(); const r = S.reservations.find((x) => x.id === id); if (r && r.status === "pending" && !partnerAlive()) { r.status = "accepted"; r.acceptedAt = Date.now(); save(); } }, 5000);
  }
  function partnerAlive() { try { return Date.now() - Number(localStorage.getItem(ALIVE) || 0) < 6000; } catch (e) { return false; } }

  /* ================================================================ PARTNER ================================================================ */
  let filter = "";
  function partner() {
    if (!window.__alive) { window.__alive = setInterval(() => { try { localStorage.setItem(ALIVE, String(Date.now())); } catch (e) {} }, 2000); try { localStorage.setItem(ALIVE, String(Date.now())); } catch (e) {} }
    const p = phById[S.partner] || PHARMACIES[0];
    const mine = S.reservations.filter((r) => r.pid === p.id).sort((a, b) => b.ts - a.ts);
    const pend = mine.filter((r) => r.status === "pending");
    const done = mine.filter((r) => r.status === "collected").length, acc = mine.filter((r) => ["accepted", "collected"].includes(r.status)).length;
    const seedN = (parseInt(p.id.slice(-3)) * 37) % 60;
    const searches = 140 + seedN + mine.length * 3;
    const lu = lastUpdate(p.id);
    const fr = Math.round((Date.now() - lu) / 60000);
    const counts = { in: 0, low: 0, out: 0 }; MEDS.forEach((m) => counts[stockOf(p.id, m.id).s]++);
    // Synthetic local demand: what citizens near this pharmacy searched today
    const demand = MEDS.slice().sort((a, b) => ((a.id.length * 7 + seedN) % 23) - ((b.id.length * 7 + seedN) % 23)).slice(0, 6).map((m, i) => ({ m, n: 48 - i * 7 + (seedN % 5) }));
    root.innerHTML = topbar() + `<main class="partner">
      <div class="p-head">
        <div><h1>${esc(p.name)} ${badge()}</h1><div class="sub">${esc(p.area)} · HFR ${esc(p.hfr)} · Pharmacist ${esc(p.pharmacist)} (HPR ${esc(p.hpr)}) · Licence ${esc(p.licence)}</div></div>
        <div class="sp"></div>
        ${EMBED ? "" : `<select id="pick" aria-label="Switch pharmacy">${PHARMACIES.map((x) => `<option value="${x.id}" ${x.id === p.id ? "selected" : ""}>${esc(x.name)} · ${esc(x.area)}</option>`).join("")}</select>`}
      </div>
      <div class="kpis">
        <div class="kpi"><div class="l">People who searched near you today</div><div class="v num">${searches}</div><div class="d up">▲ 18% vs last week</div></div>
        <div class="kpi"><div class="l">Reservations today</div><div class="v num">${mine.length + 6}</div><div class="d ${pend.length ? "dn" : "up"}">${pend.length ? pend.length + " waiting for you" : "All handled"} · ${((S.calls || {})[p.id] || 0) + 4} calls via DawaSetu</div></div>
        <div class="kpi"><div class="l">Fulfilment rate (30 days)</div><div class="v num">${Math.max(80, 96 - (S.strikes[p.id] || 0) * 4)}%</div><div class="d ${S.strikes[p.id] ? "dn" : "up"}">${S.strikes[p.id] ? S.strikes[p.id] + " strike" + (S.strikes[p.id] > 1 ? "s" : "") + " this month" : "No strikes this month"}</div></div>
        <div class="kpi"><div class="l">Stock last checked</div><div class="v num" style="font-size:24px;margin-top:8px">${fr < 1 ? "Just now" : ago(lu)}</div><div class="d"><button class="btn pri sm" id="allok" style="margin-top:6px">Mark all checked now</button></div></div>
      </div>
      <div class="grid2">
        <div style="display:grid;gap:18px">
          <div class="card"><div class="ch"><h3>Reservations</h3><span class="tag ${pend.length ? "low" : "in"}">${pend.length} new</span></div>
            <div class="cb queue">${mine.length ? mine.map((r) => qRow(r)).join("") : `<div class="empty" style="padding:24px"><div class="big">No reservations yet</div>Reserve a medicine from this pharmacy in the citizen app and it appears here instantly.</div>`}
              ${[["Rahul M.", "Paracetamol 650 mg × 2", "collected", 95], ["Fatima S.", "ORS (WHO formula) × 4", "collected", 140], ["Joseph D.", "Metformin 500 mg × 1", "collected", 210]].map(([n, t, s, mins]) => `<div class="q"><span class="av">${n[0]}</span><div><div class="t">${t}</div><div class="s">${n} · ${mins} min ago · walk-in collected</div></div><span class="tag stale">Collected</span></div>`).join("")}
            </div></div>
          <div class="card"><div class="ch"><h3>Stock on DawaSetu</h3><span class="tag in">${counts.in} in</span><span class="tag low">${counts.low} low</span><span class="tag out">${counts.out} out</span></div>
            <div class="cb"><input id="flt" placeholder="Filter medicines" value="${esc(filter)}" style="width:100%;border:1px solid var(--line);border-radius:10px;padding:9px 12px;margin-bottom:8px">
              <div class="stkwrap"><table class="stk"><thead><tr><th>Medicine</th><th>Status shown to citizens</th><th>Updated</th></tr></thead><tbody>
              ${MEDS.filter((m) => !filter || m.name.toLowerCase().includes(filter.toLowerCase())).map((m) => { const s = stockOf(p.id, m.id); return `<tr><td><b>${esc(m.name)}</b>${m.rx ? ' <span class="faint">℞</span>' : ""}</td><td><div class="tg">${["in", "low", "out"].map((k) => `<button class="${k} ${s.s === k ? "on" : ""}" data-set="${m.id}" data-k="${k}">${k === "in" ? "In" : k === "low" ? "Low" : "Out"}</button>`).join("")}</div></td><td class="faint" style="font-size:12px">${ago(s.ts)}</td></tr>`; }).join("")}
              </tbody></table></div>
              <div class="hint">Connect your billing software (Marg, GoFrugal and similar) to update automatically, upload a CSV, or tap here. Stock not updated in 24 hours is hidden from citizens.</div>
            </div></div>
        </div>
        <div style="display:grid;gap:18px">
          <div class="card"><div class="ch"><h3>DawaSetu Verified</h3>${badge().replace("<img", '<img style="width:22px"')}</div><div class="cb vet">
            ${[["Retail drug licence (Form 20/21)", p.licence + " · valid to 2029"], ["Registered pharmacist on duty", p.pharmacist + " · HPR " + p.hpr + " (mock)"], ["Facility on Health Facility Registry", "HFR " + p.hfr + " (mock)"], ["GST registration", p.gst], ["Shop visit and photos", "Visited " + p.verifiedOn + " by DawaSetu"], ["Partner agreement signed", "Stock accuracy, 15-minute reservation response, MRP pricing"]].map(([a, b]) => `<div class="vi"><span class="ok">✓</span><div>${a}<small>${esc(b)}</small></div></div>`).join("")}
          </div></div>
          <div class="plan"><div style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;opacity:.7">Your plan</div><div class="pn">DawaSetu Partner <b>${p.plan}</b></div>
            <ul><li>Listed on DawaSetu Public with the Verified badge</li><li>Reservations and local demand insights</li><li>${p.plan === "Starter" ? "Upgrade to Growth for billing-software sync" : "Billing-software sync and priority support"}</li></ul></div>
          <div class="card"><div class="ch"><h3>What people near you searched today</h3></div><div class="cb demand">
            ${demand.map(({ m, n }) => { const s = stockOf(p.id, m.id).s; return `<div class="dm"><span>${esc(m.name)}</span><span><b class="num">${n}</b> searches ${s === "out" ? `<span class="tag out" style="margin-left:6px">You're out</span>` : ""}</span></div>`; }).join("")}
            <div class="hint">Restock what your neighbourhood is asking for. Searches are counted anonymously.</div></div></div>
        </div>
      </div>
    </main>`;
    bindTop();
    const pk = $("#pick"); if (pk) pk.onchange = () => { S.partner = pk.value; save(); partner(); };
    $("#allok").onclick = () => { S.touched[p.id] = Date.now(); save(); partner(); toast("Stock marked as checked. Citizens now see <b>Updated just now</b>."); };
    const flt = $("#flt"); flt.oninput = () => { filter = flt.value; const pos = flt.selectionStart; partner(); const f2 = $("#flt"); f2.focus(); f2.setSelectionRange(pos, pos); };
    root.querySelectorAll("[data-set]").forEach((b) => (b.onclick = () => {
      S.overrides[p.id] = S.overrides[p.id] || {}; S.overrides[p.id][b.dataset.set] = { s: b.dataset.k, ts: Date.now() }; save(); partner();
    }));
    root.querySelectorAll("[data-act]").forEach((b) => (b.onclick = () => {
      const r = S.reservations.find((x) => x.id === b.dataset.id); if (!r) return;
      r.status = b.dataset.act; if (r.status === "accepted") r.acceptedAt = Date.now();
      if (r.status === "declined") { S.overrides[p.id] = S.overrides[p.id] || {}; S.overrides[p.id][r.mid] = { s: "out", ts: Date.now() }; }
      save(); partner();
      toast(r.status === "accepted" ? `Accepted. <b>${esc(r.name.split(" ")[0])}</b> has been told it's ready.` : r.status === "collected" ? "Marked collected." : "Declined. The citizen is shown other pharmacies, and the item is marked out.");
    }));
  }
  function qRow(r) {
    const m = medById[r.mid], st = RS[r.status];
    const acts = r.status === "pending" ? `<button class="btn pri sm" data-act="accepted" data-id="${r.id}">Accept</button><button class="btn sec sm" data-act="declined" data-id="${r.id}">Can't fulfil</button>`
      : r.status === "accepted" ? `<button class="btn nav sm" data-act="collected" data-id="${r.id}">Mark collected</button>` : `<span class="tag ${st[1]}">${st[0]}</span>`;
    return `<div class="q ${r.status === "pending" ? "new" : ""}"><span class="av">${esc(r.name[0])}</span><div><div class="t">${esc(m.name)} × ${r.qty}</div><div class="s">${esc(r.name)} (ABHA verified) · code <b>${r.code}</b> · ${ago(r.ts)}${m.rx ? " · ℞ check prescription" : ""}</div></div><div class="acts">${acts}</div></div>`;
  }

  /* ================================================================ SHOWCASE ================================================================ */
  function showcase() {
    root.innerHTML = topbar() + `<main class="showcase">
      <div class="phone"><iframe src="?view=citizen&inframe=1${Q.get("med") ? "&med=" + encodeURIComponent(Q.get("med")) : ""}" title="DawaSetu Public on a phone"></iframe></div>
      <div class="deskframe"><div class="bar2"><i></i><i></i><i></i><span style="margin-left:8px">DawaSetu Partner · pharmacy dashboard</span></div><iframe src="?view=partner&embed=1" title="DawaSetu Partner"></iframe></div>
    </main>`;
    bindTop();
  }

  /* ---------------- Render loop ---------------- */
  function rerender() {
    if (VIEW === "partner") return partner();
    if (VIEW === "citizen") {
      const top = root.querySelector(".top"); if (top) { top.outerHTML = topbar(); bindTop(); }
      renderList(); renderMap();
    }
  }
  document.title = VIEW === "partner" ? "DawaSetu Partner · pharmacy dashboard" : VIEW === "showcase" ? "DawaSetu Public · side by side" : document.title;
  if (VIEW === "partner") partner(); else if (VIEW === "showcase") showcase(); else citizen();
  setInterval(() => { if (VIEW === "partner" && !document.querySelector(".scrim") && document.activeElement?.id !== "flt") partner(); }, 30000);
})();
