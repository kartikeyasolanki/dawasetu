/* Nuvassa Public: citizen app (synthetic demo data). */
(function () {
  const D = window.DSP, S = window.DSPS, { $, $$, esc, km, med, ph, level, ago, rs, ICON } = S;
  const st = { tab: "search", town: "powai", q: "", medId: null, radius: 5, filter: "all", sel: null, lang: "en",
    abha: JSON.parse(sessionStorage.getItem("dsp_abha") || "null"), notify: [], refill: JSON.parse(sessionStorage.getItem("dsp_refill") || '{"metf":true}'), mem: +(sessionStorage.getItem("dsp_mem") || 0) };
  const CAM = '<svg viewBox="0 0 24 24"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/></svg>';
  const WA = '<svg viewBox="0 0 24 24"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/></svg>';
  const SOS = '<svg viewBox="0 0 24 24"><path d="M12 2v4"/><path d="m4.9 4.9 2.8 2.8"/><path d="M2 12h4"/><path d="M12 22a6 6 0 0 0 6-6v-3H6v3a6 6 0 0 0 6 6Z"/><path d="M19.1 4.9l-2.8 2.8"/><path d="M22 12h-4"/></svg>';
  const FAM = [
    { name: "Anita Patil", rel: "You", age: 54, gender: "F", abha: "91-4417-2290-5836", addr: "anita.patil@abdm",
      rx: [["MCGM UHC Powai · Dr. A. Kulkarni", "2 Dec 2026 · Metformin 500 mg, Amlodipine 5 mg, Human Insulin 40 IU/ml", "Active"], ["Municipal General Hospital, Ghatkopar", "14 Nov 2026 · Salbutamol inhaler", "Expired"]],
      refill: [["metf", "Metformin 500 mg", "12 Dec", 6], ["amlo", "Amlodipine 5 mg", "15 Dec", 9], ["insr", "Human Insulin 40 IU/ml", "10 Dec", 4]] },
    { name: "Sushila Patil", rel: "Mother", age: 78, gender: "F", abha: "91-2208-7731-4410", addr: "sushila.patil@abdm",
      rx: [["Hiranandani Clinic · Dr. S. Rao", "28 Nov 2026 · Levothyroxine 50 mcg, Atorvastatin 10 mg, Telmisartan 40 mg", "Active"]],
      refill: [["levo", "Levothyroxine 50 mcg", "9 Dec", 3], ["ator", "Atorvastatin 10 mg", "20 Dec", 14], ["telm", "Telmisartan 40 mg", "18 Dec", 12]] },
    { name: "Rohan Patil", rel: "Son", age: 12, gender: "M", abha: "91-6650-1123-9087", addr: "rohan.patil@abdm",
      rx: [["MCGM UHC Powai · Dr. A. Kulkarni", "30 Nov 2026 · Salbutamol inhaler, Montelukast 10 mg (asthma)", "Active"]],
      refill: [["salb", "Salbutamol inhaler", "22 Dec", 16], ["mont", "Montelukast 10 mg", "14 Dec", 8]] },
  ];
  const who = () => st.abha ? FAM[st.mem].name + (st.mem ? ` (${FAM[st.mem].rel.toLowerCase()} of ${FAM[0].name.split(" ")[0]})` : "") : "Guest";
  const T = {
    en: { find: "Find medicine near you", sub: "Live stock at verified pharmacies we have vetted and signed contracts with.", ph: "Search a medicine, e.g. insulin, paracetamol", near: "near", popular: "Often searched", emergency: "Emergency medicines", results: "pharmacies have it", in: "In stock", low: "Low stock", out: "Out of stock", reserve: "Reserve", call: "Call", dir: "Directions", notify: "Notify me", tabs: ["Search", "My reservations", "ABHA"], open: "Open now", verified: "Verified partner" },
    hi: { find: "अपने पास दवा ढूँढें", sub: "हमारे जाँचे और अनुबंधित फ़ार्मेसियों का लाइव स्टॉक।", ph: "दवा खोजें, जैसे इंसुलिन, पैरासिटामोल", near: "पास", popular: "अक्सर खोजी गई", emergency: "आपातकालीन दवाएँ", results: "फ़ार्मेसियों में उपलब्ध", in: "उपलब्ध", low: "कम स्टॉक", out: "स्टॉक नहीं", reserve: "रिज़र्व करें", call: "कॉल", dir: "रास्ता", notify: "सूचित करें", tabs: ["खोज", "मेरे रिज़र्वेशन", "ABHA"], open: "अभी खुला", verified: "सत्यापित पार्टनर" },
    mr: { find: "जवळ औषध शोधा", sub: "आम्ही तपासलेल्या, करारबद्ध फार्मसींचा थेट साठा.", ph: "औषध शोधा, उदा. इन्सुलिन, पॅरासिटामॉल", near: "जवळ", popular: "नेहमी शोधलेली", emergency: "आपत्कालीन औषधे", results: "फार्मसींमध्ये उपलब्ध", in: "उपलब्ध", low: "कमी साठा", out: "साठा नाही", reserve: "राखून ठेवा", call: "कॉल", dir: "मार्ग", notify: "कळवा", tabs: ["शोध", "माझी आरक्षणे", "ABHA"], open: "आता उघडे", verified: "सत्यापित भागीदार" },
  };
  const t = k => (T[st.lang] || T.en)[k];
  const town = () => D.towns.find(x => x.id === st.town);
  const root = $("#app");
  const toast = (msg, kind) => { const d = document.createElement("div"); d.className = "toast " + (kind || ""); d.innerHTML = msg; d.style.bottom = (84 + 54 * document.querySelectorAll(".toast").length) + "px"; document.body.appendChild(d); requestAnimationFrame(() => d.classList.add("on")); setTimeout(() => { d.classList.remove("on"); setTimeout(() => d.remove(), 400); }, 3200); };

  function shell() {
    root.innerHTML = `
    <header class="top">
      <div class="brand"><img src="../icons/logo-mark-light.svg" alt=""><div><b><span class="nvlogo">n<span class="nvcap"><i></i><i></i></span>vassa</span></b><small>Public · find medicine near you</small></div></div>
      <div class="topr">
        <label class="loc">${ICON.pin}<select id="town" aria-label="Your area">${D.towns.map(x => `<option value="${x.id}" ${x.id === st.town ? "selected" : ""}>${x.name}</option>`).join("")}</select></label>
        <div class="lang" role="group" aria-label="Language">${["en", "hi", "mr"].map(l => `<button data-l="${l}" class="${l === st.lang ? "on" : ""}">${{ en: "EN", hi: "हिं", mr: "मरा" }[l]}</button>`).join("")}</div>
        <button class="abhaBtn" id="abhaTop">${st.abha ? `<i class="av">${esc(st.abha.name[0])}</i><span>${esc(st.abha.name.split(" ")[0])}</span>` : `${ICON.shield}<span>ABHA login</span>`}</button>
      </div>
    </header>
    <main id="main"></main>
    <nav class="tabbar">${["search", "res", "abha"].map((k, i) => `<button data-t="${k}" class="${st.tab === k ? "on" : ""}">${[ICON.search, ICON.bag, ICON.shield][i]}<span>${t("tabs")[i]}</span>${k === "res" ? `<em id="resCount"></em>` : ""}</button>`).join("")}</nav>
    <div class="synth">Synthetic demo data · pharmacies, IDs and stock are made up</div>
    <button class="sos" id="sos" aria-label="Emergency">${SOS}<span>SOS</span></button>`;
    $("#sos").onclick = sosSheet;
    $("#town").onchange = e => { st.town = e.target.value; st.sel = null; render(); };
    $$(".lang button").forEach(b => b.onclick = () => { st.lang = b.dataset.l; shell(); render(); });
    $("#abhaTop").onclick = () => st.abha ? (st.tab = "abha", shell(), render()) : abhaSheet();
    $$(".tabbar button").forEach(b => b.onclick = () => { st.tab = b.dataset.t; shell(); render(); });
    resCount();
  }
  function resCount() { const n = S.load().filter(r => r.status === "requested" || r.status === "ready").length; const e = $("#resCount"); if (e) { e.textContent = n || ""; e.style.display = n ? "" : "none"; } }

  function render() {
    const m = $("#main"); m.className = "main tab-" + st.tab;
    if (st.tab === "res") return renderRes(m);
    if (st.tab === "abha") return renderAbha(m);
    const md = st.medId ? med(st.medId) : null;
    m.innerHTML = `
      <section class="hero ${md ? "compact" : ""}">
        ${md ? "" : `<h1>${t("find")}</h1><p>${t("sub")}</p>`}
        <div class="search"><span class="si">${ICON.search}</span><input id="q" placeholder="${t("ph")}" value="${esc(md ? md.name : st.q)}" autocomplete="off"><button id="clr" class="${md || st.q ? "" : "hide"}" aria-label="Clear">${ICON.x}</button><button id="mic" class="mic" aria-label="Search by voice" title="Speak in English, Hindi or Marathi">${MIC}</button><div class="sugg" id="sugg"></div></div>
        ${md ? "" : `<div class="quick"><button id="scanRx">${CAM}<span><b>Scan a prescription</b><small>Photo to search, all medicines at once</small></span></button><a href="whatsapp.html">${WA}<span><b>Ask on WhatsApp</b><small>“Who has insulin near Powai?”</small></span></a></div>
        <div class="chips"><span class="lab">${t("popular")}</span>${["para", "metf", "amlo", "pant", "cetz", "ors"].map(id => `<button class="chip" data-m="${id}">${esc(med(id).name.split(" ").slice(0, 2).join(" "))}</button>`).join("")}</div>
        <div class="chips em"><span class="lab">${ICON.alert}${t("emergency")}</span>${D.meds.filter(x => x.emergency).map(x => `<button class="chip red" data-m="${x.id}">${esc(x.name.split(" (")[0])}</button>`).join("")}</div>
        <div class="trust">
          <div>${ICON.shield}<b>Vetted pharmacies only</b><span>Licence checked, shop visited, contract signed</span></div>
          <div>${ICON.sync}<b>Stock updated every few hours</b><span>Synced from billing software or confirmed daily</span></div>
          <div>${ICON.trend}<b>Save with generics</b><span>See the Jan Aushadhi price beside the branded one</span></div>
        </div>`}
      </section>
      ${md ? results(md) : homeMap()}`;
    wireSearch();
    $$(".chip[data-m]").forEach(c => c.onclick = () => pickMed(c.dataset.m));
    const sr = $("#scanRx"); if (sr) sr.onclick = scanSheet;
    if (md) wireResults(md); else wireHomeMap();
  }

  function wireSearch() {
    const q = $("#q"), sg = $("#sugg");
    const show = () => {
      const v = q.value.trim().toLowerCase(); st.q = q.value;
      $("#clr").classList.toggle("hide", !v);
      if (!v) { sg.innerHTML = ""; sg.classList.remove("on"); return; }
      const hits = D.meds.filter(m => (m.name + " " + m.cat).toLowerCase().includes(v) || (v.length > 2 && m.id.startsWith(v.slice(0, 3)))).slice(0, 6);
      sg.innerHTML = hits.length ? hits.map(m => `<button data-m="${m.id}"><b>${esc(m.name)}</b><span>${esc(m.cat)}${m.rx ? " · prescription" : ""}${m.cold ? " · cold" : ""}</span></button>`).join("") : `<div class="none">No match. Try a generic name like "metformin".</div>`;
      sg.classList.add("on"); $$("button", sg).forEach(b => b.onmousedown = e => { e.preventDefault(); pickMed(b.dataset.m); });
    };
    q.oninput = show; q.onfocus = () => { if (st.medId) { q.select(); } show(); };
    q.onblur = () => setTimeout(() => sg.classList.remove("on"), 150);
    q.onkeydown = e => { if (e.key === "Enter") { const b = $("button", sg); if (b) pickMed(b.dataset.m); } };
    $("#mic").onclick = voice;
    $("#clr").onclick = () => { st.medId = null; st.q = ""; st.sel = null; render(); setTimeout(() => $("#q") && $("#q").focus(), 30); };
  }
  // voice search: Web Speech API where available, in the chosen language; spoken Hindi/Marathi words map to medicines
  const MIC = '<svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><path d="M12 18v4"/></svg>';
  const fromSpeech = S.parseMed;
  function voice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, b = $("#mic");
    const done = txt => { b.classList.remove("on"); const id = fromSpeech(txt); if (id) { toast(`${MIC} Heard “${esc(txt)}”`, "ok"); pickMed(id); } else { $("#q").value = txt; $("#q").dispatchEvent(new Event("input")); toast(`Heard “${esc(txt)}”. Pick from the list.`); } };
    if (!SR) { b.classList.add("on"); toast(`${MIC} Voice search works in Chrome and Safari. Demo: “मुझे इंसुलिन चाहिए”`); return setTimeout(() => done("मुझे इंसुलिन चाहिए"), 1400); }
    const r = new SR(); r.lang = { en: "en-IN", hi: "hi-IN", mr: "mr-IN" }[st.lang] || "en-IN"; r.interimResults = false; r.maxAlternatives = 1;
    let got = false; const demo = msg => { if (got) return; got = true; try { r.abort(); } catch (x) {} b.classList.add("on"); toast(`${MIC} ${msg} Demo: “मुझे इंसुलिन चाहिए”`); setTimeout(() => done("मुझे इंसुलिन चाहिए"), 1400); };
    setTimeout(() => demo("No voice heard."), 7000);
    b.classList.add("on"); toast(`${MIC} Listening… say a medicine name`); r.onresult = e => { if (got) return; got = true; done(e.results[0][0].transcript); }; r.onerror = e => { if (e.error === "no-speech") { got = true; b.classList.remove("on"); return toast("Didn't catch that. Try again or type the name.", "bad"); } demo("Microphone not available here."); }; r.onend = () => {}; try { r.start(); } catch (x) { r.onerror({ error: "start" }); }
  }
  const isOpen = p => { if (p.open24) return true; const n = new Date(), h = n.getHours() + n.getMinutes() / 60, [ch, cm] = p.closes.split(":").map(Number); return h >= 8.5 && h < ch + cm / 60; };

  function pickMed(id) { st.medId = id; st.sel = null; const m = med(id); st.radius = m.emergency ? 25 : 5; st.filter = "all"; render(); window.scrollTo({ top: 0, behavior: "smooth" }); }

  function nearby(md) {
    const me = town();
    return D.pharmacies.map(p => ({ p, d: km(me, p), lv: md ? level(p, md) : "in", stale: p.updatedMin > 1440 }))
      .filter(x => x.d <= st.radius).sort((a, b) => ({ in: 0, low: 1, out: 2 }[a.lv] - { in: 0, low: 1, out: 2 }[b.lv]) || (a.stale - b.stale) || a.d - b.d);
  }
  function homeMap() {
    const list = nearby(null);
    return `<section class="panel homemap"><div class="ph"><h2>${list.length} verified pharmacies within ${st.radius} km of ${esc(town().name)}</h2><div class="seg" id="rad">${[2, 5, 10, 25].map(r => `<button data-r="${r}" class="${r === st.radius ? "on" : ""}">${r} km</button>`).join("")}</div></div>
      <div class="map">${S.mapSVG(town(), st.radius, list.map(x => ({ id: x.p.id, lat: x.p.lat, lon: x.p.lon, cls: x.p.janAushadhi ? "ja" : "in" })))}</div>
      <div class="legend"><span><i class="lg in"></i>Partner pharmacy</span><span><i class="lg ja"></i>Jan Aushadhi Kendra</span><span><i class="lg me"></i>You</span></div></section>`;
  }
  function wireHomeMap() { $$("#rad button").forEach(b => b.onclick = () => { st.radius = +b.dataset.r; render(); }); $$(".pin").forEach(g => g.onclick = () => openPharm(g.dataset.id)); }

  function results(md) {
    let list = nearby(md);
    const have = list.filter(x => x.lv !== "out" && !x.stale);
    if (st.filter === "in") list = list.filter(x => x.lv !== "out");
    if (st.filter === "ja") list = list.filter(x => x.p.janAushadhi);
    if (st.filter === "open") list = list.filter(x => isOpen(x.p));
    const cheapest = Math.min(...have.map(x => x.p.janAushadhi ? md.ja : md.mrp), md.mrp);
    const save = md.mrp - md.ja;
    return `
    <section class="medhead">
      <div class="mi"><div class="mic ${md.emergency ? "red" : ""}">${md.emergency ? ICON.alert : ICON.bag}</div>
        <div><h2>${esc(md.name)}</h2><p>${esc(md.form)} · ${esc(md.cat)} ${md.rx ? `<span class="tag rx">${ICON.rx}Prescription needed</span>` : `<span class="tag ok">No prescription needed</span>`} ${md.cold ? `<span class="tag cold">${ICON.snow}Keep cold</span>` : ""}</p></div></div>
      <div class="stats">
        <div><b class="${have.length ? "g" : "r"}">${have.length}</b><span>${t("results")} within ${st.radius} km</span></div>
        <div><b>${rs(cheapest)}</b><span>lowest price nearby</span></div>
        ${save > 0 ? `<div class="save"><b>${rs(save)}</b><span>saved with the generic (${rs(md.ja)} vs ${rs(md.mrp)})</span></div>` : ""}
      </div>
    </section>
    <section class="resgrid">
      <div class="listcol">
        <div class="filters"><div class="seg" id="rad">${[2, 5, 10, 25].map(r => `<button data-r="${r}" class="${r === st.radius ? "on" : ""}">${r} km</button>`).join("")}</div>
          <div class="seg" id="flt">${[["all", "All"], ["in", t("in")], ["open", t("open")], ["ja", "Jan Aushadhi"]].map(f => `<button data-f="${f[0]}" class="${f[0] === st.filter ? "on" : ""}">${f[1]}</button>`).join("")}</div></div>
        ${have.length ? "" : `<div class="empty">${ICON.alert}<div><b>No verified pharmacy within ${st.radius} km has it right now.</b><span>${st.radius < 25 ? "Widen the search, or " : ""}we can notify you the moment a partner restocks.</span><div class="row">${st.radius < 25 ? `<button class="btn ghost" id="widen">Search 25 km</button>` : ""}<button class="btn" id="notifyAll">${ICON.bell}${t("notify")}</button></div></div></div>`}
        <div class="cards">${list.map(x => card(x, md)).join("") || `<div class="muted pad">No pharmacies match this filter.</div>`}</div>
      </div>
      <div class="mapcol"><div class="map sticky">${S.mapSVG(town(), st.radius, list.map(x => ({ id: x.p.id, lat: x.p.lat, lon: x.p.lon, cls: (x.stale ? "stale" : x.lv) + (st.sel === x.p.id ? " sel" : ""), label: st.sel === x.p.id ? x.p.name : "" })))}</div>
        <div class="legend"><span><i class="lg in"></i>${t("in")}</span><span><i class="lg low"></i>${t("low")}</span><span><i class="lg out"></i>${t("out")}</span><span><i class="lg stale"></i>Not updated in 24 h</span></div></div>
    </section>`;
  }
  function card(x, md) {
    const p = x.p, price = p.janAushadhi ? md.ja : md.mrp, q = p.stock[md.id] || 0;
    const lv = x.stale ? "stale" : x.lv;
    const lvTxt = x.stale ? "May have changed" : t(x.lv) + (x.lv === "low" ? ` · ${q} left` : "");
    return `<article class="pcard ${lv} ${st.sel === p.id ? "sel" : ""}" data-id="${p.id}">
      <div class="pc1"><div><h3>${esc(p.name)}</h3><p>${esc(p.addr)} · ${x.d.toFixed(1)} km</p></div><span class="lvl ${lv}">${lvTxt}</span></div>
      <div class="pc2">
        <span class="vbadge">${ICON.shield}${t("verified")}</span>
        ${p.janAushadhi ? `<span class="tag ja">Jan Aushadhi</span>` : ""}
        <span class="meta ${isOpen(p) ? "" : "warn"}">${ICON.clock}${p.open24 ? "Open 24 hours" : isOpen(p) ? "Open till " + p.closes : "Closed now · opens 08:30"}</span>
        <span class="meta ${x.stale ? "warn" : ""}">${ICON.sync}Stock ${ago(p.updatedMin)}</span>
        <span class="meta acc ${S.accuracy(p) < 90 ? "warn" : ""}" title="How often the medicine was really there when people came">★ ${p.rating} · ${S.accuracy(p)}% stock accurate</span>
      </div>
      <div class="pc3"><div class="price"><b>${rs(price)}</b><span>${esc(md.form)}${!p.janAushadhi && md.ja < md.mrp ? ` · generic ${rs(md.ja)} at Jan Aushadhi` : ""}</span></div>
        <div class="acts">${x.lv !== "out" && !x.stale ? `<button class="btn" data-act="reserve">${ICON.bag}${t("reserve")}</button>` : `<button class="btn ghost" data-act="notify">${ICON.bell}${t("notify")}</button>`}
          <button class="icon" data-act="call" aria-label="${t("call")}">${ICON.phone}</button><button class="icon" data-act="dir" aria-label="${t("dir")}">${ICON.nav}</button></div></div>
    </article>`;
  }
  function wireResults(md) {
    $$("#rad button").forEach(b => b.onclick = () => { st.radius = +b.dataset.r; render(); });
    $$("#flt button").forEach(b => b.onclick = () => { st.filter = b.dataset.f; render(); });
    const w = $("#widen"); if (w) w.onclick = () => { st.radius = 25; render(); };
    const na = $("#notifyAll"); if (na) na.onclick = () => { st.notify.push(md.id); toast(`${ICON.bell} We'll alert you when a partner near ${esc(town().name)} restocks ${esc(md.name)}.`, "ok"); };
    $$(".pcard").forEach(c => {
      c.onclick = e => { const a = e.target.closest("[data-act]"); const id = c.dataset.id;
        if (!a && e.target.closest("h3")) return openPharm(id);
        if (!a) { st.sel = id; render(); const el = $(`.pcard[data-id="${id}"]`); el && el.scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
        const p = ph(id);
        if (a.dataset.act === "reserve") reserveSheet(p, md);
        if (a.dataset.act === "notify") toast(`${ICON.bell} You'll be notified when ${esc(p.name)} restocks.`, "ok");
        if (a.dataset.act === "call") toast(`${ICON.phone} Calling ${esc(p.name)} · ${esc(p.phone)} (demo)`);
        if (a.dataset.act === "dir") toast(`${ICON.nav} Opening directions to ${esc(p.addr)} (demo)`);
      };
    });
    $$(".pin").forEach(g => g.onclick = () => { st.sel = g.dataset.id; render(); const el = $(`.pcard[data-id="${g.dataset.id}"]`); el && el.scrollIntoView({ block: "center", behavior: "smooth" }); });
  }

  // ---------- sheets
  function sheet(html, cls) {
    const o = document.createElement("div"); o.className = "sheetwrap"; o.innerHTML = `<div class="scrim"></div><div class="sheet ${cls || ""}" role="dialog"><button class="sx" aria-label="Close">${ICON.x}</button>${html}</div>`;
    document.body.appendChild(o); requestAnimationFrame(() => o.classList.add("on"));
    const close = () => { o.classList.remove("on"); setTimeout(() => o.remove(), 300); };
    $(".scrim", o).onclick = close; $(".sx", o).onclick = close; return { o, close };
  }
  function openPharm(id) {
    const p = ph(id), d = km(town(), p);
    const inStock = D.meds.filter(m => level(p, m) !== "out").length;
    const { o, close } = sheet(`<h2>${esc(p.name)}</h2><p class="muted">${esc(p.addr)} · ${d.toFixed(1)} km · ${p.open24 ? "Open 24 hours" : "Open till " + p.closes}</p>
      <div class="vbox">${ICON.shield}<div><b>Verified Nuvassa partner since ${esc(p.since)}</b><span>Drug licence ${esc(p.licence)} · ABDM facility ID ${esc(p.hfr)} · Pharmacist ${esc(p.pharmacist)}</span></div></div>
      <p><b>${inStock}</b> of ${D.meds.length} listed medicines in stock · stock ${ago(p.updatedMin)} · <b>${S.accuracy(p)}%</b> stock accuracy · ★ ${p.rating}</p>
      <div class="minis">${D.meds.slice(0, 12).map(m => `<span class="mini ${level(p, m)}">${esc(/insulin/i.test(m.name)?"Insulin":m.name.split(" ")[0])}</span>`).join("")}</div>
      <button class="btn ghost big" id="flag">${ICON.alert}Report wrong stock</button><p class="muted small">Our team checks with the pharmacy within 1 working day. Three confirmed reports in a month suspend the verified badge.</p>`);
    $("#flag", o).onclick = () => { close(); toast(`${ICON.check} Thanks. We'll check ${esc(p.name)}'s stock with them today.`, "ok"); };
  }
  function reserveSheet(p, md) {
    if (md.rx && !st.abha) { return abhaSheet(() => reserveSheet(p, md), `${esc(md.name)} needs a prescription. Sign in with ABHA so the pharmacy can see your e-prescription.`); }
    const price = p.janAushadhi ? md.ja : md.mrp;
    const { o, close } = sheet(`<h2>Reserve ${esc(md.name)}</h2><p class="muted">at ${esc(p.name)}, ${esc(p.addr)}</p>
      <div class="qty"><span>Quantity</span><div class="stepper"><button data-d="-1">−</button><b id="qn">1</b><button data-d="1">+</button></div><span class="muted">${esc(md.form)}</span></div>
      ${md.rx ? `<div class="consent">${ICON.lock}<div><b>Share your prescription with this pharmacy?</b><span>Prescription from <b>MCGM Urban Health Centre, Powai</b>, Dr. A. Kulkarni, 2 Dec 2026, linked to ABHA ${esc(st.abha.abha)}. Shared for 24 hours only, for dispensing. You can revoke it any time.</span><label><input type="checkbox" id="cons" checked> I consent (as required under the DPDP Act 2023)</label></div></div>` : ""}
      <div class="modes" id="modes"><button data-mode="pickup" class="on">${ICON.store || ICON.bag}<b>Pick up</b><span>Free · held 2 hours</span></button><button data-mode="delivery" ${km(town(), p) > 5 ? "disabled" : ""}>${ICON.nav}<b>Home delivery</b><span>${km(town(), p) > 5 ? "Only within 5 km" : "₹30 · pharmacy rider · about 45 min"}</span></button></div>
      <div class="sum"><span id="payl">Pay at the counter</span><b id="tot">${rs(price)}</b></div>
      <p class="muted small" id="modeNote">The pharmacy accepts within 15 minutes and holds it for 2 hours. If they can't, we offer the next nearest partner.</p>
      <button class="btn big" id="go">${ICON.bag}Confirm reservation</button>`);
    let q = 1, mode = "pickup"; const fee = () => mode === "delivery" ? 30 : 0;
    const tot = () => { $("#tot", o).textContent = rs(price * q + fee()); $("#payl", o).textContent = mode === "delivery" ? "Pay the rider (cash or UPI), incl. ₹30 delivery" : "Pay at the counter"; $("#modeNote", o).textContent = mode === "delivery" ? `${p.name}'s rider brings it to your door. Share the code with the rider; for prescription medicines the rider checks your e-prescription.` : "The pharmacy accepts within 15 minutes and holds it for 2 hours. If they can't, we offer the next nearest partner."; };
    $$(".stepper button", o).forEach(b => b.onclick = () => { q = Math.max(1, Math.min(Math.max(1, p.stock[md.id]), q + +b.dataset.d)); $("#qn", o).textContent = q; tot(); });
    $$("#modes button", o).forEach(b => b.onclick = () => { if (b.disabled) return; mode = b.dataset.mode; $$("#modes button", o).forEach(x => x.classList.toggle("on", x === b)); tot(); });
    $("#go", o).onclick = () => {
      if (md.rx && !$("#cons", o).checked) return toast("Consent is needed to share the prescription.", "bad");
      const r = S.reserve({ id: "R" + Date.now().toString().slice(-6), at: Date.now(), pid: p.id, pname: p.name, paddr: p.addr, mid: md.id, mname: md.name, qty: q, amount: price * q + fee(), mode,
        who: who(), abha: st.abha ? FAM[st.mem].abha : null, rx: md.rx, status: "requested" });
      close(); toast(`${ICON.check} Reservation sent to ${esc(p.name)}. Waiting for them to accept.`, "ok");
      if (!S.partnerAlive()) setTimeout(() => { const cur = S.load().find(x => x.id === r.id); if (cur && cur.status === "requested") S.update(r.id, { status: "ready", code: String(1000 + Math.floor(Math.random() * 8999)), holdTill: Date.now() + 7200000 }); }, 6000);
      st.tab = "res"; shell(); render();
    };
  }
  function abhaSheet(after, why) {
    const { o, close } = sheet(`<div class="abhahead"><div class="abhalogo">ABHA</div><div><h2>Sign in with ABHA</h2><p class="muted">Ayushman Bharat Health Account · demo of ABDM integration</p></div></div>
      ${why ? `<div class="note">${why}</div>` : ""}
      <div id="step1"><label>ABHA number or ABHA address</label><input id="abhaIn" placeholder="91-5678-2345-1029 or name@abdm" value="91-4417-2290-5836"><button class="btn big" id="sendOtp">Send OTP</button>
        <p class="muted small">Don't have ABHA? Create one free at abha.abdm.gov.in. Nuvassa never stores your Aadhaar.</p></div>
      <div id="step2" class="hide"><label>Enter the 6-digit OTP sent to +91 98•••••410</label><div class="otp">${[0, 1, 2, 3, 4, 5].map(() => `<input maxlength="1" inputmode="numeric">`).join("")}</div><button class="btn big" id="verify">Verify and continue</button><p class="muted small">Demo: any 6 digits work.</p></div>
      <div id="step3" class="hide"><div class="consent">${ICON.lock}<div><b>Nuvassa requests access to:</b><span>Your name, age and gender · prescriptions from linked facilities (MCGM UHC Powai, ABDM facility IN2700418236), for 30 days · purpose: dispensing medicine</span></div></div><button class="btn big" id="allow">Allow</button><button class="btn ghost big" id="deny">Deny</button></div>`, "abha");
    $("#sendOtp", o).onclick = () => { $("#step1", o).classList.add("hide"); $("#step2", o).classList.remove("hide"); const ins = $$(".otp input", o); ins[0].focus(); ins.forEach((i, k) => i.oninput = () => { if (i.value && ins[k + 1]) ins[k + 1].focus(); }); };
    $("#verify", o).onclick = () => { const v = $$(".otp input", o).map(i => i.value).join(""); if (v.length < 6) { $$(".otp input", o).forEach(i => i.value = "1"); } $("#step2", o).classList.add("hide"); $("#step3", o).classList.remove("hide"); };
    $("#deny", o).onclick = close;
    $("#allow", o).onclick = () => {
      st.abha = { name: "Anita Patil", abha: "91-4417-2290-5836", addr: "anita.patil@abdm", age: 54, gender: "F", town: "Powai" };
      sessionStorage.setItem("dsp_abha", JSON.stringify(st.abha)); close(); toast(`${ICON.check} Signed in with ABHA as ${st.abha.name}.`, "ok"); shell(); render(); if (after) setTimeout(after, 350);
    };
  }

  // ---------- prescription photo to search (reading is simulated in this demo)
  const SAMPLE_RX = S.SAMPLE_RX;
  function scanSheet() {
    const { o, close } = sheet(`<h2>Scan a prescription</h2><p class="muted">Take a photo of a paper prescription. Nuvassa reads the medicines and finds one pharmacy near you that has all of them.</p>
      <div id="sc1" class="scanopts"><label class="scanbtn">${CAM}<b>Take or upload a photo</b><span>Camera or gallery</span><input type="file" accept="image/*" capture="environment" id="rxFile" hidden></label><button class="scanbtn" id="rxSample">${ICON.rx}<b>Use a sample prescription</b><span>For the demo</span></button></div>
      <div id="sc2" class="hide"><div class="scanview"><div id="rxImg"></div><i class="scanline"></i></div><p class="muted small center" id="scanTxt">Reading handwriting…</p></div>
      <div id="sc3" class="hide"></div>
      <p class="muted small">Demo: in this prototype every photo is read as the sample prescription. The real version reads it on the phone and a pharmacist confirms it before dispensing.</p>`, "scan");
    const go = imgHtml => {
      $("#sc1", o).classList.add("hide"); $("#sc2", o).classList.remove("hide"); $("#rxImg", o).innerHTML = imgHtml;
      setTimeout(() => { $("#scanTxt", o).textContent = "Matching medicine names and doses…"; }, 900);
      setTimeout(() => results(), 1900);
    };
    const results = () => {
      const found = [["metf", "1-0-1 × 30 days", 60], ["amlo", "0-0-1 × 30 days", 30], ["pant", "1-0-0 × 14 days", 14]];
      const strips = (id, n) => Math.ceil(n / (+(med(id).form.match(/\d+/) || [10])[0]));
      const cands = D.pharmacies.map(p => ({ p, d: km(town(), p) })).filter(x => found.every(([id]) => level(x.p, med(id)) !== "out") && x.p.updatedMin < 1440).sort((x, y) => x.d - y.d);
      const best = cands[0];
      const total = best ? found.reduce((s, [id, , n]) => s + strips(id, n) * (best.p.janAushadhi ? med(id).ja : med(id).mrp), 0) : 0;
      $("#sc2", o).classList.add("hide"); const r = $("#sc3", o); r.classList.remove("hide");
      r.innerHTML = `<div class="found">${found.map(([id, dose, n]) => `<div class="rx"><div>${ICON.check}</div><div><b>${esc(med(id).name)}</b><span>${dose} · ${strips(id, n)} ${esc(med(id).form.split(" ")[0])}${strips(id, n) > 1 ? "s" : ""}</span></div><button class="btn ghost sm" data-find="${id}">Find</button></div>`).join("")}</div>
        ${best ? `<div class="vbox">${ICON.store}<div><b>All 3 at ${esc(best.p.name)}, ${best.d.toFixed(1)} km</b><span>${esc(best.p.addr)} · ${best.p.open24 ? "open 24 hours" : "open till " + best.p.closes} · total ${rs(total)}</span></div></div>
        <button class="btn big" id="resAll">${ICON.bag}Reserve all 3 here</button>` : `<div class="note">No single partner has all three. Search them one by one.</div>`}`;
      $$("[data-find]", r).forEach(b => b.onclick = () => { close(); pickMed(b.dataset.find); });
      const ra = $("#resAll", r); if (ra) ra.onclick = () => {
        S.reserve({ id: "R" + Date.now().toString().slice(-6), at: Date.now(), pid: best.p.id, pname: best.p.name, paddr: best.p.addr, mid: "metf", mname: "Prescription: Metformin, Amlodipine, Pantoprazole", qty: 1, amount: total, mode: "pickup", who: who(), abha: st.abha ? FAM[st.mem].abha : null, rx: true, status: "requested" });
        close(); toast(`${ICON.check} Sent the whole prescription to ${esc(best.p.name)}.`, "ok"); st.tab = "res"; shell(); render();
        if (!S.partnerAlive()) setTimeout(() => { const cur = S.load()[0]; if (cur && cur.status === "requested") S.update(cur.id, { status: "ready", code: String(1000 + Math.floor(Math.random() * 8999)), holdTill: Date.now() + 7200000 }); }, 6000);
      };
    };
    $("#rxSample", o).onclick = () => go(SAMPLE_RX);
    $("#rxFile", o).onchange = e => { const f = e.target.files && e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => go(`<img src="${rd.result}" alt="Your prescription">`); rd.readAsDataURL(f); };
  }

  // ---------- emergency
  function sosSheet() {
    const em = D.meds.filter(m => m.emergency);
    const list = D.pharmacies.map(p => ({ p, d: km(town(), p) })).filter(x => S.isOpen(x.p) && x.p.updatedMin < 1440).sort((a, b) => a.d - b.d).slice(0, 4);
    const { o } = sheet(`<div class="sosh"><div class="sosi">${SOS}</div><div><h2>Emergency help</h2><p class="muted">Nearest help from ${esc(town().name)}, right now.</p></div></div>
      <a class="btn big redfill" href="tel:108">${ICON.phone}Call 108 ambulance</a>
      <h3 class="pt">Open now, with emergency medicines</h3>
      ${list.map(x => `<div class="rx em"><div>${ICON.store}</div><div><b>${esc(x.p.name)} · ${x.d.toFixed(1)} km</b><span>${x.p.open24 ? "Open 24 hours" : "Open till " + x.p.closes}</span><div class="minis">${em.map(m => `<span class="mini ${level(x.p, m)}">${esc(/insulin/i.test(m.name)?"Insulin":m.name.split(" ")[0])}${level(x.p, m) !== "out" ? " " + x.p.stock[m.id] : ""}</span>`).join("")}</div></div><button class="icon" data-call="${x.p.id}" aria-label="Call">${ICON.phone}</button></div>`).join("")}
      <div class="rx"><div>${ICON.alert}</div><div><b>Municipal General Hospital, Ghatkopar</b><span>Casualty open 24 hours · anti-snake venom and insulin stocked (government)</span></div></div>
      <p class="muted small">If someone is not breathing, has severe bleeding or a snake bite, call 108 first.</p>`, "sossheet");
    $$("[data-call]", o).forEach(b => b.onclick = () => toast(`${ICON.phone} Calling ${esc(ph(b.dataset.call).name)} · ${esc(ph(b.dataset.call).phone)} (demo)`));
  }

  // ---------- reservations tab
  function renderRes(m) {
    const list = S.load();
    m.innerHTML = `<section class="panel"><h2 class="pt">My reservations</h2>${list.length ? list.map(r => {
      const steps = r.mode === "delivery" ? [["requested", "Sent"], ["ready", "Rider on the way"], ["picked", "Delivered"]] : [["requested", "Sent"], ["ready", "Accepted and held"], ["picked", "Picked up"]], idx = r.status === "declined" ? 0 : steps.findIndex(s => s[0] === r.status);
      return `<article class="rcard ${r.status}"><div class="rc1"><div><h3>${esc(r.mname)} × ${r.qty}</h3><p>${esc(r.pname)} · ${esc(r.paddr)}</p></div><b>${rs(r.amount)}</b></div>
        ${r.status === "declined" ? `<div class="note bad">${esc(r.pname)} couldn't hold it. <button class="link" data-retry="${r.mid}">Find the next nearest partner →</button></div>` :
        `<ol class="steps">${steps.map((s, i) => `<li class="${i <= idx ? "done" : ""}"><i>${i <= idx ? ICON.check : ""}</i>${s[1]}</li>`).join("")}</ol>`}
        ${r.status === "ready" ? `<div class="code"><span>${r.mode === "delivery" ? "Share this code with the rider" : "Show this code at the counter"}</span><b>${r.code}</b><span>${r.mode === "delivery" ? "Arriving by " + new Date(r.at + 2700000).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "Held till " + new Date(r.holdTill).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span></div>` : ""}
        ${r.status === "requested" ? `<p class="muted small">${ICON.clock} Waiting for the pharmacy to accept (within 15 minutes)…</p>` : ""}
        ${r.status === "picked" ? (r.rated ? `<p class="okline">${ICON.check} Thanks for rating. ${r.rated.ok ? "It was there as shown." : "We'll check their stock today."} ${"★".repeat(r.rated.stars)}</p>` : `<div class="rate" data-r="${r.id}"><b>Was the medicine there as Nuvassa showed?</b><div class="row"><button class="btn ghost sm" data-ok="1">${ICON.check}Yes</button><button class="btn red sm" data-ok="0">No, it wasn't</button><span class="stars">${[1, 2, 3, 4, 5].map(n => `<button data-s="${n}" class="${n <= 4 ? "on" : ""}">★</button>`).join("")}</span></div><span class="muted small">Your answer feeds the pharmacy's stock-accuracy score.</span></div>`) : ""}</article>`; }).join("") :
      `<div class="emptybig">${ICON.bag}<b>No reservations yet</b><span>Search a medicine and tap Reserve. The pharmacy holds it for you for 2 hours.</span></div>`}</section>`;
    $$("[data-retry]", m).forEach(b => b.onclick = () => { st.tab = "search"; shell(); pickMed(b.dataset.retry); });
    $$(".rate", m).forEach(box => { let stars = 4;
      $$("[data-s]", box).forEach(s => s.onclick = () => { stars = +s.dataset.s; $$("[data-s]", box).forEach(x => x.classList.toggle("on", +x.dataset.s <= stars)); });
      $$("[data-ok]", box).forEach(b => b.onclick = () => { S.update(box.dataset.r, { rated: { ok: b.dataset.ok === "1", stars } }); toast(`${ICON.check} Thanks. ${b.dataset.ok === "1" ? "Rating saved." : "Our team will check that pharmacy today."}`, "ok"); }); });
  }
  function renderAbha(m) {
    if (!st.abha) { m.innerHTML = `<section class="panel center"><div class="emptybig">${ICON.shield}<b>Your health ID, one tap away</b><span>Sign in with ABHA to reserve prescription medicines, keep your e-prescriptions in one place and get refill reminders.</span><button class="btn big" id="abhaGo">Sign in with ABHA</button></div></section>`; $("#abhaGo").onclick = () => abhaSheet(); return; }
    const a = FAM[st.mem];
    m.innerHTML = `<section class="panel"><div class="fam"><span class="muted small">Family on this account</span><div class="famrow">${FAM.map((f, i) => `<button data-mem="${i}" class="${i === st.mem ? "on" : ""}"><i>${esc(f.name[0])}</i><span><b>${esc(f.name.split(" ")[0])}</b><small>${esc(f.rel)} · ${f.age}</small></span></button>`).join("")}<button class="add" id="addFam">+ Add family member</button></div></div>
      <div class="abhacard"><div class="ac1"><span>Ayushman Bharat Health Account</span><b>ABHA</b></div><div class="ac2"><i>${esc(a.name[0])}</i><div><b>${esc(a.name)}</b><span>${a.age} · ${a.gender === "F" ? "Female" : "Male"} · Powai${st.mem ? " · managed by " + esc(FAM[0].name.split(" ")[0]) : ""}</span></div></div><div class="ac3"><div><span>ABHA number</span><b>${esc(a.abha)}</b></div><div><span>ABHA address</span><b>${esc(a.addr)}</b></div></div><div class="ac4">Demo card · not a real ABHA</div></div>
      <h3 class="pt">Linked prescriptions</h3>
      ${a.rx.map(r => `<div class="rx"><div>${ICON.rx}</div><div><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div><span class="tag ${r[2] === "Active" ? "ok" : ""}">${r[2]}</span></div>`).join("")}
      <h3 class="pt">Refill reminders</h3>
      ${a.refill.map(([id, n, d, left]) => `<div class="rx refill"><div>${ICON.bell}</div><div><b>${n}</b><span>Runs out about ${d} (${left} days left, from your prescription). We remind you 3 days before and can auto-reserve at your usual pharmacy.</span></div><label class="sw"><input type="checkbox" data-refill="${id}" ${st.refill[st.mem + id] || (!st.mem && id === "metf" && st.refill.metf) ? "checked" : ""}><i></i></label></div>`).join("")}
      <h3 class="pt">Consents</h3><div class="rx"><div>${ICON.lock}</div><div><b>Nuvassa Public</b><span>Name, age, gender, prescriptions · 30 days · dispensing</span></div><button class="btn ghost sm" id="revoke">Revoke</button></div>
      <button class="btn ghost big" id="out">Sign out</button></section>`;
    $$("[data-refill]", m).forEach(c => c.onchange = () => { st.refill[st.mem + c.dataset.refill] = c.checked; sessionStorage.setItem("dsp_refill", JSON.stringify(st.refill)); toast(c.checked ? `${ICON.bell} Reminder on. We'll message you 3 days before it runs out.` : "Reminder off.", c.checked ? "ok" : ""); });
    $$("[data-mem]", m).forEach(b => b.onclick = () => { st.mem = +b.dataset.mem; sessionStorage.setItem("dsp_mem", st.mem); render(); toast(`Now acting for ${esc(FAM[st.mem].name)}. Reservations and reminders use their ABHA.`); });
    $("#addFam").onclick = () => toast("Add a member with their ABHA number and an OTP on their phone (or yours, for a child). Demo only.");
    $("#revoke").onclick = $("#out").onclick = () => { st.abha = null; sessionStorage.removeItem("dsp_abha"); toast("Signed out and consent revoked."); shell(); render(); };
  }

  S.onChange(() => { resCount(); if (st.tab === "res") render(); const last = S.load()[0]; if (last && last.status === "ready" && !last._seen) { last._seen = 1; } });
  let lastStates = {};
  S.onChange(list => { list.forEach(r => { if (lastStates[r.id] && lastStates[r.id] !== r.status) { if (r.status === "ready") toast(`${ICON.check} ${esc(r.pname)} accepted. Pickup code ${r.code}.`, "ok"); if (r.status === "declined") toast(`${esc(r.pname)} couldn't hold it. Try the next partner.`, "bad"); } lastStates[r.id] = r.status; }); });
  S.load().forEach(r => lastStates[r.id] = r.status);
  window.addEventListener("storage", e => { if (e.key === "dsp_stock_v1") { S.applyStockEdits(); if (st.tab === "search") render(); } });
  const q = new URLSearchParams(location.search); if (q.get("lang")) st.lang = q.get("lang");
  shell(); render();
  window.DSPApp = { pickMed, st, render };
})();
