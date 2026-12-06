/* DawaSetu Public: citizen app (synthetic demo data). */
(function () {
  const D = window.DSP, S = window.DSPS, { $, $$, esc, km, med, ph, level, ago, rs, ICON } = S;
  const st = { tab: "search", town: "powai", q: "", medId: null, radius: 5, filter: "all", sel: null, lang: "en",
    abha: JSON.parse(sessionStorage.getItem("dsp_abha") || "null"), notify: [], refill: JSON.parse(sessionStorage.getItem("dsp_refill") || '{"metf":true}') };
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
      <div class="brand"><img src="../icons/logo-mark-light.svg" alt=""><div><b>Dawa<span>Setu</span></b><small>Public · find medicine near you</small></div></div>
      <div class="topr">
        <label class="loc">${ICON.pin}<select id="town" aria-label="Your area">${D.towns.map(x => `<option value="${x.id}" ${x.id === st.town ? "selected" : ""}>${x.name}</option>`).join("")}</select></label>
        <div class="lang" role="group" aria-label="Language">${["en", "hi", "mr"].map(l => `<button data-l="${l}" class="${l === st.lang ? "on" : ""}">${{ en: "EN", hi: "हिं", mr: "मरा" }[l]}</button>`).join("")}</div>
        <button class="abhaBtn" id="abhaTop">${st.abha ? `<i class="av">${esc(st.abha.name[0])}</i><span>${esc(st.abha.name.split(" ")[0])}</span>` : `${ICON.shield}<span>ABHA login</span>`}</button>
      </div>
    </header>
    <main id="main"></main>
    <nav class="tabbar">${["search", "res", "abha"].map((k, i) => `<button data-t="${k}" class="${st.tab === k ? "on" : ""}">${[ICON.search, ICON.bag, ICON.shield][i]}<span>${t("tabs")[i]}</span>${k === "res" ? `<em id="resCount"></em>` : ""}</button>`).join("")}</nav>
    <div class="synth">Synthetic demo data · pharmacies, IDs and stock are made up</div>`;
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
        ${md ? "" : `<div class="chips"><span class="lab">${t("popular")}</span>${["para", "metf", "amlo", "pant", "cetz", "ors"].map(id => `<button class="chip" data-m="${id}">${esc(med(id).name.split(" ").slice(0, 2).join(" "))}</button>`).join("")}</div>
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
  const ALIAS = { "इंसुलिन": "insr", "इन्सुलिन": "insr", "insulin": "insr", "शुगर": "metf", "मधुमेह": "metf", "sugar": "metf", "बुखार": "para", "ताप": "para", "fever": "para", "पैरासिटामोल": "para", "पॅरासिटामॉल": "para", "दमा": "salb", "अस्थमा": "salb", "asthma": "salb", "बीपी": "amlo", "bp": "amlo", "blood pressure": "amlo", "एसिडिटी": "pant", "acidity": "pant", "दस्त": "ors", "जुलाब": "ors", "loose motion": "ors", "सांप": "asv", "साप": "asv", "snake": "asv", "एलर्जी": "cetz", "allergy": "cetz", "खांसी": "cetz", "थायराइड": "levo", "thyroid": "levo", "मलेरिया": "act", "malaria": "act" };
  function fromSpeech(txt) {
    const v = txt.toLowerCase().trim();
    const k = Object.keys(ALIAS).find(w => v.includes(w)); if (k) return ALIAS[k];
    const m = D.meds.find(x => v.includes(x.name.toLowerCase().split(" ")[0])); return m ? m.id : null;
  }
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
        <span class="meta">★ ${p.rating}</span>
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
      <div class="vbox">${ICON.shield}<div><b>Verified DawaSetu partner since ${esc(p.since)}</b><span>Drug licence ${esc(p.licence)} · ABDM facility ID ${esc(p.hfr)} · Pharmacist ${esc(p.pharmacist)}</span></div></div>
      <p><b>${inStock}</b> of ${D.meds.length} listed medicines in stock · stock ${ago(p.updatedMin)}</p>
      <div class="minis">${D.meds.slice(0, 12).map(m => `<span class="mini ${level(p, m)}">${esc(m.name.split(" ")[0])}</span>`).join("")}</div>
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
        who: st.abha ? st.abha.name : "Guest", abha: st.abha ? st.abha.abha : null, rx: md.rx, status: "requested" });
      close(); toast(`${ICON.check} Reservation sent to ${esc(p.name)}. Waiting for them to accept.`, "ok");
      if (!S.partnerAlive()) setTimeout(() => { const cur = S.load().find(x => x.id === r.id); if (cur && cur.status === "requested") S.update(r.id, { status: "ready", code: String(1000 + Math.floor(Math.random() * 8999)), holdTill: Date.now() + 7200000 }); }, 6000);
      st.tab = "res"; shell(); render();
    };
  }
  function abhaSheet(after, why) {
    const { o, close } = sheet(`<div class="abhahead"><div class="abhalogo">ABHA</div><div><h2>Sign in with ABHA</h2><p class="muted">Ayushman Bharat Health Account · demo of ABDM integration</p></div></div>
      ${why ? `<div class="note">${why}</div>` : ""}
      <div id="step1"><label>ABHA number or ABHA address</label><input id="abhaIn" placeholder="91-5678-2345-1029 or name@abdm" value="91-4417-2290-5836"><button class="btn big" id="sendOtp">Send OTP</button>
        <p class="muted small">Don't have ABHA? Create one free at abha.abdm.gov.in. DawaSetu never stores your Aadhaar.</p></div>
      <div id="step2" class="hide"><label>Enter the 6-digit OTP sent to +91 98•••••410</label><div class="otp">${[0, 1, 2, 3, 4, 5].map(() => `<input maxlength="1" inputmode="numeric">`).join("")}</div><button class="btn big" id="verify">Verify and continue</button><p class="muted small">Demo: any 6 digits work.</p></div>
      <div id="step3" class="hide"><div class="consent">${ICON.lock}<div><b>DawaSetu requests access to:</b><span>Your name, age and gender · prescriptions from linked facilities (MCGM UHC Powai, ABDM facility IN2700418236), for 30 days · purpose: dispensing medicine</span></div></div><button class="btn big" id="allow">Allow</button><button class="btn ghost big" id="deny">Deny</button></div>`, "abha");
    $("#sendOtp", o).onclick = () => { $("#step1", o).classList.add("hide"); $("#step2", o).classList.remove("hide"); const ins = $$(".otp input", o); ins[0].focus(); ins.forEach((i, k) => i.oninput = () => { if (i.value && ins[k + 1]) ins[k + 1].focus(); }); };
    $("#verify", o).onclick = () => { const v = $$(".otp input", o).map(i => i.value).join(""); if (v.length < 6) { $$(".otp input", o).forEach(i => i.value = "1"); } $("#step2", o).classList.add("hide"); $("#step3", o).classList.remove("hide"); };
    $("#deny", o).onclick = close;
    $("#allow", o).onclick = () => {
      st.abha = { name: "Anita Patil", abha: "91-4417-2290-5836", addr: "anita.patil@abdm", age: 54, gender: "F", town: "Powai" };
      sessionStorage.setItem("dsp_abha", JSON.stringify(st.abha)); close(); toast(`${ICON.check} Signed in with ABHA as ${st.abha.name}.`, "ok"); shell(); render(); if (after) setTimeout(after, 350);
    };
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
        ${r.status === "requested" ? `<p class="muted small">${ICON.clock} Waiting for the pharmacy to accept (within 15 minutes)…</p>` : ""}</article>`; }).join("") :
      `<div class="emptybig">${ICON.bag}<b>No reservations yet</b><span>Search a medicine and tap Reserve. The pharmacy holds it for you for 2 hours.</span></div>`}</section>`;
    $$("[data-retry]", m).forEach(b => b.onclick = () => { st.tab = "search"; shell(); pickMed(b.dataset.retry); });
  }
  function renderAbha(m) {
    if (!st.abha) { m.innerHTML = `<section class="panel center"><div class="emptybig">${ICON.shield}<b>Your health ID, one tap away</b><span>Sign in with ABHA to reserve prescription medicines, keep your e-prescriptions in one place and get refill reminders.</span><button class="btn big" id="abhaGo">Sign in with ABHA</button></div></section>`; $("#abhaGo").onclick = () => abhaSheet(); return; }
    const a = st.abha;
    m.innerHTML = `<section class="panel"><div class="abhacard"><div class="ac1"><span>Ayushman Bharat Health Account</span><b>ABHA</b></div><div class="ac2"><i>${esc(a.name[0])}</i><div><b>${esc(a.name)}</b><span>${a.age} · ${a.gender === "F" ? "Female" : "Male"} · ${esc(a.town)}</span></div></div><div class="ac3"><div><span>ABHA number</span><b>${esc(a.abha)}</b></div><div><span>ABHA address</span><b>${esc(a.addr)}</b></div></div><div class="ac4">Demo card · not a real ABHA</div></div>
      <h3 class="pt">Linked prescriptions</h3>
      <div class="rx"><div>${ICON.rx}</div><div><b>MCGM UHC Powai · Dr. A. Kulkarni</b><span>2 Dec 2026 · Metformin 500 mg, Amlodipine 5 mg, Human Insulin 40 IU/ml</span></div><span class="tag ok">Active</span></div>
      <div class="rx"><div>${ICON.rx}</div><div><b>Municipal General Hospital, Ghatkopar</b><span>14 Nov 2026 · Salbutamol inhaler</span></div><span class="tag">Expired</span></div>
      <h3 class="pt">Refill reminders</h3>
      ${[["metf", "Metformin 500 mg", "12 Dec", 6], ["amlo", "Amlodipine 5 mg", "15 Dec", 9], ["insr", "Human Insulin 40 IU/ml", "10 Dec", 4]].map(([id, n, d, left]) => `<div class="rx refill"><div>${ICON.bell}</div><div><b>${n}</b><span>Runs out about ${d} (${left} days left, from your prescription). We remind you 3 days before and can auto-reserve at your usual pharmacy.</span></div><label class="sw"><input type="checkbox" data-refill="${id}" ${st.refill[id] ? "checked" : ""}><i></i></label></div>`).join("")}
      <h3 class="pt">Consents</h3><div class="rx"><div>${ICON.lock}</div><div><b>DawaSetu Public</b><span>Name, age, gender, prescriptions · 30 days · dispensing</span></div><button class="btn ghost sm" id="revoke">Revoke</button></div>
      <button class="btn ghost big" id="out">Sign out</button></section>`;
    $$("[data-refill]", m).forEach(c => c.onchange = () => { st.refill[c.dataset.refill] = c.checked; sessionStorage.setItem("dsp_refill", JSON.stringify(st.refill)); toast(c.checked ? `${ICON.bell} Reminder on. We'll message you 3 days before it runs out.` : "Reminder off.", c.checked ? "ok" : ""); });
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
