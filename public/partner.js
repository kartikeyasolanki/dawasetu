/* Nuvassa Partner: pharmacy portal (synthetic demo data). Talks to the citizen app through shared.js (same browser). */
(function () {
  const D = window.DSP, S = window.DSPS, { $, $$, esc, med, ph, level, ago, rs, ICON } = S;
  const p = ph(D.demoPharmacy);
  const root = $("#papp");
  const st = { find: "", flash: null };
  const toast = (msg, kind) => { const d = document.createElement("div"); d.className = "toast ptoast " + (kind || ""); d.innerHTML = msg; d.style.bottom = (24 + 54 * document.querySelectorAll(".toast").length) + "px"; document.body.appendChild(d); requestAnimationFrame(() => d.classList.add("on")); setTimeout(() => { d.classList.remove("on"); setTimeout(() => d.remove(), 400); }, 3200); };
  const beat = () => { try { localStorage.setItem("dsp_partner_alive", String(Date.now())); } catch (e) {} };
  beat(); setInterval(beat, 2000);
  window.addEventListener("pagehide", () => { try { localStorage.removeItem("dsp_partner_alive"); } catch (e) {} });

  // synthetic demand: searches near this store in the last 7 days
  const demand = [["insr", 64], ["mont", 41], ["salb", 37], ["levo", 29], ["amox", 24], ["ondn", 18], ["act", 12]];
  const ICONS = Object.assign({}, ICON, {
    grid: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    box: '<svg viewBox="0 0 24 24"><path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/></svg>',
    chart: '<svg viewBox="0 0 24 24"><path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="5"/><rect x="12" y="8" width="3" height="9"/><rect x="17" y="5" width="3" height="12"/></svg>',
    card: '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>',
  });

  function shell() {
    root.innerHTML = `<div class="pw">
      <aside class="side">
        <div class="brand"><img src="../icons/logo-mark-light.svg" alt=""><div><b><span class="nvlogo">n<span class="nvcap"><i></i><i></i></span>vassa</span></b><small>Partner · pharmacy portal</small></div></div>
        <nav>
          <a href="#dash" class="on">${ICONS.grid}Dashboard</a>
          <a href="#res">${ICONS.bag}Reservations<em id="navc"></em></a>
          <a href="#stock">${ICONS.box}Stock</a>
          <a href="#expiry">${ICONS.clock}Near expiry</a>
          <a href="#insights">${ICONS.chart}Demand insights</a>
          <a href="#plan">${ICONS.card}Plan and billing</a>
        </nav>
        <div class="store"><b>${esc(p.name)}</b>${esc(p.addr)}<br>Pharmacist on duty: ${esc(p.pharmacist)}</div>
      </aside>
      <main class="pmain">
        <div class="phead" id="dash"><div><h1>${["Good morning", "Good afternoon", "Good evening"][new Date().getHours() < 12 ? 0 : new Date().getHours() < 17 ? 1 : 2]}, ${esc(p.name)}</h1><p>${esc(p.addr)} · Verified Nuvassa partner since ${esc(p.since)}</p></div>
          <span class="live"><i></i>Live on Nuvassa Public</span></div>
        <section class="kpis">
          <div class="kpi"><span>Searches within 2 km today</span><b>312</b><small>▲ 18% vs last week</small></div>
          <div class="kpi"><span>Reservations this week</span><b id="kRes">27</b><small id="kWait" class="w"></small></div>
          <div class="kpi"><span>Walk-ins sent by Nuvassa</span><b>61</b><small>≈ ₹38,400 sales this month</small></div>
          <div class="kpi"><span>Stock freshness score</span><b>98%</b><small>Synced every 15 min</small></div>
        </section>
        <section class="g2">
          <div class="box" id="res"><div class="bh"><h2>${ICONS.bag}Incoming reservations</h2><span class="muted">Accept within 15 minutes · held for 2 hours</span></div><div id="incList"></div></div>
          <div class="box" id="stock"><div class="bh"><h2>${ICONS.box}Your stock on Nuvassa</h2><span class="muted">${D.meds.length} listed medicines</span></div>
            <div class="syncrow">${ICONS.sync}<div><b>Billing software connected.</b> Stock syncs every 15 min; last sync ${ago(p.updatedMin)}. Edit here only to correct a count.</div></div>
            <input class="sfind" id="sfind" placeholder="Find a medicine in your stock">
            <div class="scroll"><table class="stbl"><thead><tr><th>Medicine</th><th>Status</th><th>Qty</th></tr></thead><tbody id="stb"></tbody></table></div></div>
        </section>
        <section class="box" id="expiry"><div class="bh"><h2>${ICONS.clock}Near-expiry stock: sell it, don't bin it</h2><span class="muted">Nuvassa Grid preview · links your shop to government PHCs nearby</span></div>
          <div id="expList"></div>
          <div class="tip">${ICONS.trend}<div>Instead of expiring on your shelf, medicines with 2 to 4 months left are offered to PHCs that are about to run out. The PHC pays a rate agreed with the district, and the government van picks it up on its route.</div></div></section>
        <section class="g2">
          <div class="box" id="insights"><div class="bh"><h2>${ICONS.chart}Searched near you, last 7 days</h2><span class="muted">Medicines people looked for within 2 km</span></div>
            <div class="bars" id="bars"></div>
            <div class="tip">${ICONS.trend}<div id="tipTxt"></div></div></div>
          <div class="box" id="plan"><div class="bh"><h2>${ICONS.shield}Verification and plan</h2></div>
            <div class="ver">
              <div><span>Drug licence (Maharashtra FDA)</span><b>${esc(p.licence)}</b></div>
              <div><span>ABDM facility ID (HFR)</span><b>${esc(p.hfr)}</b></div>
              <div><span>Pharmacist ID (HPR)</span><b>${esc(p.hpr)}</b></div>
              <div><span>Last field audit</span><b>28 Nov 2026 · passed</b></div>
            </div>
            <div class="okline">${ICONS.check}Partner agreement signed · stock accuracy 97% on last spot check</div>
            <div class="plan" style="margin-top:14px"><div>Verified Partner plan</div><div class="pp">₹499 <small>/ month</small></div>
              <ul><li>${ICONS.check}Listed to citizens searching nearby</li><li>${ICONS.check}Reservations and pickup codes</li><li>${ICONS.check}Demand insights for your area</li><li>${ICONS.check}ABHA e-prescription view, with patient consent</li></ul>
              <div class="gov">Proposed: part of the fee co-funded by the government for stores in underserved wards. Pilot months are free.</div></div>
          </div>
        </section>
        <p class="muted small">Synthetic demo data. Store, licence and IDs are made up.</p>
      </main></div>`;
    $$(".side nav a").forEach(a => a.onclick = e => { e.preventDefault(); $$(".side nav a").forEach(x => x.classList.remove("on")); a.classList.add("on"); const t = $(a.getAttribute("href")); t && t.scrollIntoView({ behavior: "smooth", block: "start" }); });
    $("#sfind").oninput = e => { st.find = e.target.value.toLowerCase(); stock(); };
    reservations(); stock(); insights(); expiry();
  }

  function reservations() {
    const all = S.load();
    const list = all.filter(r => r.status !== "picked" || Date.now() - r.at < 3600e3).slice(0, 8);
    const waiting = all.filter(r => r.status === "requested").length;
    const nc = $("#navc"); nc.textContent = waiting || ""; nc.style.display = waiting ? "" : "none";
    $("#kWait").textContent = waiting ? waiting + " waiting now" : "All handled";
    $("#incList").innerHTML = list.length ? list.map(r => {
      const m = med(r.mid), mine = r.pid === p.id, have = p.stock[r.mid] || 0;
      return `<article class="inc ${r.status}" data-id="${r.id}">
        <div class="i1"><div><h3>${esc(r.mname)} × ${r.qty}</h3><p>${esc(r.who)}${r.abha ? " · ABHA linked" : ""} · ${new Date(r.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}${mine ? "" : ` · for ${esc(r.pname)} (shown for demo)`}</p></div><b>${rs(r.amount)}</b></div>
        <div class="i2">${r.via === "whatsapp" ? `<span class="tag ok">via WhatsApp</span>` : ""}${r.mode === "delivery" ? `<span class="tag ja">${ICON.nav}Home delivery · ₹30</span>` : `<span class="tag">Counter pickup</span>`}${r.rx ? `<span class="tag rx">${ICON.rx}e-prescription shared via ABHA</span>` : `<span class="tag ok">No prescription needed</span>`}<span class="tag">${have} in stock</span>${m && m.cold ? `<span class="tag cold">${ICON.snow}Keep cold</span>` : ""}</div>
        <div class="i3">${r.status === "requested" ? `<button class="btn sm" data-a="accept">${ICON.check}Accept and hold</button><button class="btn red sm" data-a="decline">Can't hold</button>${r.rx ? `<button class="btn ghost sm" data-a="rx">${ICON.rx}View prescription</button>` : ""}` :
          r.status === "ready" ? `<span class="codebig">${r.code}</span><span class="muted small">Held till ${new Date(r.holdTill).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span><button class="btn ghost sm" data-a="picked">Mark picked up</button>` :
          r.status === "declined" ? `<span class="muted small">Declined · customer offered the next nearest partner</span>` : `<span class="muted small">${ICON.check} Picked up</span>`}</div></article>`;
    }).join("") : `<div class="none"><b>No reservations yet</b>When someone nearby reserves a medicine on Nuvassa Public, it appears here instantly.</div>`;
    $$("#incList [data-a]").forEach(b => b.onclick = () => {
      const id = b.closest(".inc").dataset.id, r = S.load().find(x => x.id === id), a = b.dataset.a;
      if (a === "accept") {
        const code = String(1000 + Math.floor(Math.random() * 8999));
        S.update(id, { status: "ready", code, holdTill: Date.now() + 7200000 });
        if (r.pid === p.id && p.stock[r.mid] >= r.qty) { p.stock[r.mid] -= r.qty; S.saveStock(p); st.flash = r.mid; stock(); }
        toast(`${ICON.check} Accepted. Pickup code ${code} sent to the customer.`, "ok");
      }
      if (a === "decline") { S.update(id, { status: "declined" }); toast("Declined. The customer is offered the next nearest partner."); }
      if (a === "picked") { S.update(id, { status: "picked" }); toast(`${ICON.check} Marked as picked up.`, "ok"); }
      if (a === "rx") toast(`${ICON.rx} e-Prescription: MCGM UHC Powai, Dr. A. Kulkarni, 2 Dec 2026 (demo, consent valid 24 h)`);
    });
  }

  const exp = [
    { id: "amox", batch: "AMX24K19", qty: 12, exp: "Feb 2027", days: 72, phc: "MCGM Urban Health Centre, Chandivali", dkm: 1.8, need: "runs out in 5 days", rate: 0.7 },
    { id: "ors", batch: "ORS2409B", qty: 40, exp: "Mar 2027", days: 98, phc: "MCGM Dispensary, Saki Naka", dkm: 3.1, need: "diarrhoea cases up this week", rate: 0.8 },
    { id: "ifa", batch: "IFA24H07", qty: 25, exp: "Jan 2027", days: 41, phc: "MCGM Maternity Home, Powai", dkm: 2.4, need: "antenatal clinic on Tuesday", rate: 0.65 },
  ];
  const expSt = {};
  function expiry() {
    $("#expList").innerHTML = `<table class="stbl"><thead><tr><th>Medicine and batch</th><th>Expires</th><th>Qty</th><th>Matched PHC</th><th></th></tr></thead><tbody>${exp.map((x, i) => { const m = med(x.id), s = expSt[i], val = x.qty * m.mrp * x.rate;
      return `<tr><td class="mn"><b>${esc(m.name)}</b><span>Batch ${x.batch}</span></td><td><span class="lvl ${x.days < 60 ? "out" : "low"}">${x.exp} · ${x.days} days</span></td><td><b>${x.qty}</b></td>
        <td class="mn"><b>${esc(x.phc)}</b><span>${x.dkm} km · ${esc(x.need)}</span></td>
        <td>${!s ? `<button class="btn sm" data-x="${i}">Offer for ${rs(val)}</button>` : s === "sent" ? `<span class="muted small">${ICON.clock} Waiting for the PHC pharmacist…</span>` : `<span class="okline" style="margin:0">${ICON.check}Accepted · van pickup Tue</span>`}</td></tr>`; }).join("")}</tbody></table>`;
    $$("#expList [data-x]").forEach(b => b.onclick = () => { const i = +b.dataset.x; expSt[i] = "sent"; expiry(); toast(`${ICON.check} Offered to ${esc(exp[i].phc)} through Nuvassa Grid.`, "ok");
      setTimeout(() => { expSt[i] = "ok"; expiry(); toast(`${ICON.check} ${esc(exp[i].phc)} accepted. The district van collects it on Tuesday's route.`, "ok"); }, 3500); });
  }

  function stock() {
    const rows = D.meds.filter(m => !st.find || m.name.toLowerCase().includes(st.find));
    $("#stb").innerHTML = rows.map(m => { const lv = level(p, m);
      return `<tr data-m="${m.id}" class="${st.flash === m.id ? "flash" : ""}"><td class="mn"><b>${esc(m.name)}</b><span>${esc(m.form)} · ${rs(p.janAushadhi ? m.ja : m.mrp)}</span></td>
        <td><span class="lvl ${lv}">${{ in: "In stock", low: "Low", out: "Out" }[lv]}</span></td>
        <td><span class="qtyc"><button data-d="-1" aria-label="Less">−</button><b>${p.stock[m.id] || 0}</b><button data-d="1" aria-label="More">+</button></span></td></tr>`; }).join("");
    st.flash = null;
    $$("#stb button").forEach(b => b.onclick = () => { const id = b.closest("tr").dataset.m; p.stock[id] = Math.max(0, (p.stock[id] || 0) + +b.dataset.d); p.updatedMin = 0; S.saveStock(p); st.flash = id; stock(); });
  }

  function insights() {
    const max = demand[0][1];
    $("#bars").innerHTML = demand.map(([id, n]) => { const m = med(id), out = level(p, m) === "out";
      return `<div class="bar"><span>${esc(m.name.split(" ").slice(0, 2).join(" "))}${out ? ` <em class="outm">you're out</em>` : ""}</span><span class="tr"><i class="${out ? "hot" : ""}" style="width:${(n / max * 100).toFixed(0)}%"></i></span><b>${n}</b></div>`; }).join("");
    const miss = demand.filter(([id]) => level(p, med(id)) === "out").map(([id, n]) => ({ m: med(id), n }));
    $("#tipTxt").innerHTML = miss.length ? `<b>${miss.map(x => esc(/insulin/i.test(x.m.name)?"Insulin":x.m.name.split(" ")[0])).join(", ")}</b>: ${miss.reduce((a, x) => a + x.n, 0)} people searched near you this week while you were out of stock. Stocking ${miss.length > 1 ? "them" : "it"} could bring roughly ${rs(miss.reduce((a, x) => a + x.n * x.m.mrp * .6, 0))} more sales a week.` : `You had every top-searched medicine in stock this week. Well done.`;
  }

  S.onChange(() => { reservations(); });
  let seen = new Set(S.load().map(r => r.id));
  S.onChange(list => { list.forEach(r => { if (!seen.has(r.id)) { seen.add(r.id); if (r.status === "requested") toast(`${ICON.bell} New reservation: ${esc(r.mname)} × ${r.qty} from ${esc(r.who)}`, "ok"); } }); });
  window.addEventListener("storage", e => { if (e.key === "dsp_stock_v1") { S.applyStockEdits(); stock(); insights(); } });
  shell();
  window.DSPPartner = { p, render: shell };
})();
