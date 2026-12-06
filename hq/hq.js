/* Nuvassa HQ: the company admin console across Nuvassa Gov, Nuvassa Public (+ Partner) and Nuvassa Grid.
   Gov numbers come from the same synthetic Palghar data as the command centre; Public from the Mumbai demo data;
   live reservations come from the shared store, so actions in the app, WhatsApp bot and Partner portal show up here. */
(function () {
  const D = window.DSP, G = window.DS_DATA, S = window.DSPS, { $, $$, esc, km, med, ph, level, ago, rs, ICON } = S;
  const root = $("#hq");
  const st = { ed: "all", vet: {}, susp: {} };
  const toast = (msg, kind) => { const d = document.createElement("div"); d.className = "toast " + (kind || ""); d.innerHTML = msg; d.style.bottom = (24 + 54 * document.querySelectorAll(".toast").length) + "px"; document.body.appendChild(d); requestAnimationFrame(() => d.classList.add("on")); setTimeout(() => { d.classList.remove("on"); setTimeout(() => d.remove(), 400); }, 3400); };
  const I = {
    home: ICON.home, gov: '<svg viewBox="0 0 24 24"><path d="M3 21h18"/><path d="M5 21V10l7-5 7 5v11"/><path d="M9 21v-6h6v6"/></svg>',
    store: ICON.store, check: ICON.check, shield: ICON.shield, grid: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M7.3 11 16.7 7M7.3 13l9.4 4"/></svg>',
    chart: '<svg viewBox="0 0 24 24"><path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="5"/><rect x="12" y="8" width="3" height="9"/><rect x="17" y="5" width="3" height="12"/></svg>',
    rupee: '<svg viewBox="0 0 24 24"><path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3a5 5 0 0 0 0-10"/></svg>', bolt: '<svg viewBox="0 0 24 24"><path d="M13 2 3 14h9l-1 8 10-12h-9z"/></svg>',
  };

  // ---------- Nuvassa Gov: days of cover per PHC from the Palghar data
  const gov = G.phcs.map(p => {
    let worst = { cover: 1e9, mi: 0 };
    G.meds.forEach((m, mi) => { const use = G.base[p.id][mi]; if (!use || use < 1) return; const qty = (G.stock[p.id][mi] || []).reduce((s, b) => s + b.qty, 0); const c = qty / use; if (c < worst.cover) worst = { cover: c, mi }; });
    return { p, cover: worst.cover, med: G.meds[worst.mi].name };
  });
  const red = gov.filter(x => x.cover < 7), amber = gov.filter(x => x.cover >= 7 && x.cover < 14);
  const atRisk = gov.slice().sort((a, b) => a.cover - b.cover).slice(0, 6);

  // ---------- Nuvassa Public
  const partners = D.pharmacies;
  const stale = partners.filter(p => p.updatedMin > 1440);
  const avgAcc = Math.round(partners.reduce((s, p) => s + S.accuracy(p), 0) / partners.length);
  const applicants = [
    { id: "A1", name: "Navkar Medical & General", area: "Saki Naka, Andheri East", lic: "MH-MUM-21B-551208", hfr: "IN2718830271", checks: [1, 1, 1, 1], sync: "Billing software" },
    { id: "A2", name: "Health First Chemists", area: "Vikhroli West", lic: "MH-MUM-20B-402917", hfr: "IN2720094418", checks: [1, 1, 0, 0], sync: "Phone app" },
    { id: "A3", name: "Jan Aushadhi Kendra, Kanjurmarg", area: "Kanjurmarg East", lic: "MH-MUM-22B-118733", hfr: "IN2701188452", checks: [1, 1, 1, 0], sync: "PMBI software" },
    { id: "A4", name: "City Care Pharmacy", area: "Sion", lic: "MH-MUM-23B-090114", hfr: "pending", checks: [1, 0, 0, 0], sync: "CSV upload" },
  ];
  const CHK = ["Licence verified (FDA)", "ABDM facility ID", "Shop visit", "Contract signed"];

  // pharma insights: unmet searches (% of searches with no stock within 2 km), synthetic but stable
  const HM = ["insr", "salb", "mont", "levo", "amox", "asv"], HA = ["powai", "andheri", "kurla", "ghatkopar", "dharavi", "malad", "borivali"];
  const unmet = (mid, tid) => { const t = D.towns.find(x => x.id === tid); const near = partners.filter(p => km(t, p) <= 3); const have = near.filter(p => level(p, med(mid)) !== "out").length; return Math.round(100 * (1 - have / Math.max(1, near.length)) * .9 + (mid.length * 3 + tid.length) % 9); };
  const heat = v => { const a = Math.min(1, v / 100); const c1 = [255, 244, 226], c2 = [244, 163, 64], c3 = [201, 67, 30]; const mix = (x, y, k) => x.map((v, i) => Math.round(v + (y[i] - v) * k)); const c = a < .5 ? mix(c1, c2, a * 2) : mix(c2, c3, (a - .5) * 2); return `rgb(${c.join(",")})`; };

  // revenue model (monthly, proposed)
  const REV = [
    ["Nuvassa Gov · district subscriptions", "1 district × ₹1,00,000 / month (proposed Palghar pilot)", 100000, "#1D3B6E"],
    ["Nuvassa Partner · pharmacy fees", `${partners.length} partners × ₹499 (pilot months free)`, partners.length * 499, "#13A08A"],
    ["Government co-funding of partner fees", "Proposed ₹200 per partner in underserved wards", 18 * 200, "#0E7A69"],
    ["Nuvassa Insights · shortage data licences", "2 pharma / distributor licences × ₹40,000", 80000, "#6E5BD6"],
    ["Delivery and Grid commissions", "₹5 per delivery, 2% of Grid transfers", 14500, "#F4A340"],
  ];
  const MRR = REV.reduce((s, r) => s + r[2], 0);

  function shell() {
    const live = S.load();
    root.innerHTML = `<div class="hw">
      <aside class="hside">
        <div class="brand"><img src="../icons/logo-mark-light.svg" alt=""><div><b><span class="nvlogo">n<span class="nvcap"><i></i><i></i></span>vassa</span></b><small>HQ · company control centre</small></div></div>
        <div class="who"><i>K</i><div><b>Kartikeya Solanki</b>Founder and CEO · admin</div></div>
        <nav>
          <h6>Company</h6>
          <a href="#ov" class="on">${I.home}Overview</a>
          <a href="#live">${I.bolt}Live activity<em id="liveN">${live.filter(r => r.status === "requested").length || ""}</em></a>
          <h6>Editions</h6>
          <a href="#gov"><span class="dot" style="background:#5B86D6"></span>Nuvassa Gov</a>
          <a href="#pub"><span class="dot" style="background:#13A08A"></span>Nuvassa Public</a>
          <a href="#vet"><span class="dot" style="background:#13A08A"></span>Partner vetting<em>${applicants.length}</em></a>
          <a href="#quality"><span class="dot" style="background:#13A08A"></span>Quality and trust</a>
          <a href="#grid"><span class="dot" style="background:#F4A340"></span>Nuvassa Grid</a>
          <h6>Business</h6>
          <a href="#insights">${I.chart}Pharma insights</a>
          <a href="#rev">${I.rupee}Revenue</a>
        </nav>
      </aside>
      <main class="hmain">
        <div class="htop" id="ov"><div><h1>Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, Kartikeya</h1><p>Everything Nuvassa runs, in one place · ${new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} · synthetic demo data</p></div>
          <div class="edseg" id="edseg">${[["all", "All editions"], ["gov", "Gov"], ["pub", "Public"]].map(([k, l]) => `<button data-e="${k}" class="${st.ed === k ? "on" : ""}">${l}</button>`).join("")}</div></div>
        <section class="band">
          <div class="k" data-ed="gov"><span>Gov · PHCs live (Palghar)</span><b>${G.phcs.length}</b><small>1 district · 8 talukas</small></div>
          <div class="k" data-ed="gov"><span>Gov · PHCs under 7 days of cover</span><b>${red.length}</b><small class="w">${amber.length} more under 14 days</small></div>
          <div class="k pub" data-ed="pub"><span>Public · verified partners (Mumbai)</span><b>${partners.length}</b><small>${applicants.length} in vetting · target 200 by June</small></div>
          <div class="k pub" data-ed="pub"><span>Public · average stock accuracy</span><b>${avgAcc}%</b><small class="${stale.length ? "w" : ""}">${stale.length} partners not updated in 24 h</small></div>
          <div class="k grid"><span>Grid · near-expiry stock rescued</span><b>₹1.9 L</b><small>this month, 14 transfers to PHCs</small></div>
          <div class="k biz"><span>Monthly revenue (proposed model)</span><b>${rs(MRR)}</b><small>${rs(MRR * 12)} a year run-rate</small></div>
        </section>
        <section class="g3">
          <div class="box gov" data-ed="gov" id="gov"><div class="bh"><h2>${I.gov}PHCs closest to a stock-out</h2><span class="ed">Nuvassa Gov</span></div>
            <div class="g2" style="gap:12px"><div class="hmap gmap">${govMap()}</div>
            <table class="tbl"><thead><tr><th>PHC</th><th>Medicine</th><th>Cover</th></tr></thead><tbody>${atRisk.map(x => `<tr><td><b>${esc(x.p.name)}</b><span class="s">${esc(x.p.taluka)}</span></td><td>${esc(x.med.split(" ").slice(0, 2).join(" "))}</td><td><span class="pill ${x.cover < 7 ? "r" : x.cover < 14 ? "a" : ""}">${x.cover < 1 ? "<1 day" : Math.round(x.cover) + (Math.round(x.cover) === 1 ? " day" : " days")}</span></td></tr>`).join("")}</tbody></table></div>
            <div class="v3" style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><a class="btn navy sm" href="../index.html" target="_blank">Open Palghar command centre</a><button class="btn ghost sm" id="nudge">Nudge district pharmacist</button></div></div>
          <div class="box" id="live"><div class="bh"><h2>${I.bolt}Live activity</h2><span class="muted">From the app, WhatsApp and Partner portal</span></div><div class="feed" id="feed"></div></div>
        </section>
        <section class="g2">
          <div class="box pub" data-ed="pub" id="pub"><div class="bh"><h2>${I.store}Partners across Mumbai</h2><span class="ed pub">Nuvassa Public</span></div>
            <div class="hmap">${S.mapSVG({ lat: 19.09, lon: 72.87 }, 13, partners.map(p => ({ id: p.id, lat: p.lat, lon: p.lon, cls: p.updatedMin > 1440 ? "stale" : st.susp[p.id] ? "out" : p.janAushadhi ? "ja" : "in" })), { w: 600, h: 300 })}</div>
            <div class="legend"><span><i class="lg in"></i>Live partner</span><span><i class="lg ja"></i>Jan Aushadhi</span><span><i class="lg stale"></i>Stale stock</span><span><i class="lg out"></i>Badge suspended</span></div>
            <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><a class="btn sm" href="../public/" target="_blank">Citizen app</a><a class="btn ghost sm" href="../public/partner.html" target="_blank">Partner portal</a><a class="btn ghost sm" href="../public/whatsapp.html" target="_blank">WhatsApp bot</a></div></div>
          <div class="box pub" data-ed="pub" id="vet"><div class="bh"><h2>${I.check}Partner vetting queue</h2><span class="ed pub">Nuvassa Partner</span></div><div id="vq"></div></div>
        </section>
        <section class="g2">
          <div class="box pub" data-ed="pub" id="quality"><div class="bh"><h2>${I.shield}Quality and trust</h2><span class="muted">Lowest stock accuracy first · rule: 3 confirmed wrong-stock reports in a month suspends the badge</span></div><div id="qt"></div></div>
          <div class="box grd" id="grid"><div class="bh"><h2>${I.grid}Nuvassa Grid: private stock to government gaps</h2><span class="ed grd">Grid preview</span></div>
            <table class="tbl"><thead><tr><th>From partner</th><th>To government centre</th><th>Medicine</th><th>Status</th></tr></thead><tbody>
              <tr><td><b>${esc(ph(D.demoPharmacy).name)}</b><span class="s">Powai · near expiry, 72 days</span></td><td><b>MCGM UHC Chandivali</b><span class="s">runs out in 5 days</span></td><td>Amoxicillin 500 mg × 12</td><td><span class="pill">Van pickup Tue</span></td></tr>
              <tr><td><b>Jan Aushadhi Kendra, LBS Marg</b><span class="s">Kurla</span></td><td><b>MCGM Dispensary, Saki Naka</b><span class="s">diarrhoea cluster</span></td><td>ORS × 40</td><td><span class="pill a">Awaiting PHC</span></td></tr>
              <tr><td><b>Mahalaxmi Pharmacy</b><span class="s">Malad · near expiry, 41 days</span></td><td><b>MCGM Maternity Home, Malad</b><span class="s">antenatal clinic</span></td><td>Iron-Folic Acid × 25</td><td><span class="pill b">Matched</span></td></tr>
            </tbody></table>
            <div class="note2">Grid needs a rate contract with each district or municipal body, the slow government step. Until then it runs as a pilot with near-expiry stock only, where both sides clearly win.</div></div>
        </section>
        <section class="g2">
          <div class="box biz" id="insights"><div class="bh"><h2>${I.chart}Nuvassa Insights: unmet demand by area</h2><span class="ed biz">Data product</span></div>
            <table class="heat"><thead><tr><th></th>${HA.map(a => `<th>${esc(D.towns.find(t => t.id === a).name.split(" ")[0])}</th>`).join("")}</tr></thead><tbody>
              ${HM.map(mid => `<tr><th>${esc(med(mid).name.split(" ").slice(0, 2).join(" "))}</th>${HA.map(a => { const v = Math.min(99, unmet(mid, a)); return `<td style="background:${heat(v)};color:${v > 60 ? "#fff" : "#3A2104"}">${v}%</td>`; }).join("")}</tr>`).join("")}
            </tbody></table>
            <div class="legendh">Share of searches with no stock within 3 km<i></i>more unmet</div>
            <div class="note2">Sold to pharma companies and distributors as aggregated, area-level signals only: no names, phone numbers or ABHA data ever leave Nuvassa (DPDP Act 2023). This tells a distributor where to send stock this week.</div>
            <div style="margin-top:10px"><button class="btn vi sm" id="csv">Export anonymised CSV</button></div></div>
          <div class="box biz" id="rev"><div class="bh"><h2>${I.rupee}Revenue by edition (proposed, monthly)</h2><span class="ed biz">Business</span></div>
            <div class="rev">${REV.map(r => `<div class="rv"><span><b>${esc(r[0])}</b><span class="s muted" style="display:block;font-size:11.5px">${esc(r[1])}</span></span><span class="tr"><i style="width:${(r[2] / REV[0][2] * 100).toFixed(0)}%;background:${r[3]}"></i></span><b>${rs(r[2])}</b></div>`).join("")}</div>
            <div class="total"><span>Monthly total</span><b>${rs(MRR)}</b></div>
            <div class="note2">These are planning numbers to test, not results. The Gov fee and the pharmacy fee are still open decisions.</div></div>
        </section>
      </main></div>`;
    $$(".hside a").forEach(a => a.onclick = e => { e.preventDefault(); $$(".hside a").forEach(x => x.classList.remove("on")); a.classList.add("on"); const t = $(a.getAttribute("href")); t && t.scrollIntoView({ behavior: "smooth", block: "start" }); });
    $$("#edseg button").forEach(b => b.onclick = () => { st.ed = b.dataset.e; shell(); });
    $$("[data-ed]").forEach(el => el.classList.toggle("hide-ed", st.ed !== "all" && el.dataset.ed !== st.ed));
    $("#nudge").onclick = () => toast(`${ICON.bell} Sent the district pharmacist a WhatsApp nudge about ${red.length} PHCs under 7 days of cover.`, "ok");
    $("#csv").onclick = exportCSV;
    vetting(); quality(); feed();
  }

  function govMap() {
    const g = window.DS_GEO && DS_GEO.palghar; const W = 300, H = 300;
    const lats = G.phcs.map(p => p.lat), lons = G.phcs.map(p => p.lon);
    const la0 = Math.min(...lats) - .08, la1 = Math.max(...lats) + .08, lo0 = Math.min(...lons) - .1, lo1 = Math.max(...lons) + .1;
    const sc = Math.min(W / (lo1 - lo0), H / (la1 - la0)), ox = (W - (lo1 - lo0) * sc) / 2, oy = (H - (la1 - la0) * sc) / 2;
    const P = (la, lo) => [ox + (lo - lo0) * sc, oy + (la1 - la) * sc];
    let land = ""; if (g) { const polys = g.type === "MultiPolygon" ? g.coordinates : [g.coordinates]; land = polys.map(poly => poly.map(r => "M" + r.map(c => P(c[1], c[0]).map(v => v.toFixed(1)).join(",")).join("L") + "Z").join("")).join(""); }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet"><rect class="sea" width="${W}" height="${H}"/><path class="land" d="${land}" fill-rule="evenodd"/>${gov.map(x => { const [cx, cy] = P(x.p.lat, x.p.lon); return `<circle class="p" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${x.cover < 7 ? 6 : 4.5}" fill="${x.cover < 7 ? "#E5484D" : x.cover < 14 ? "#E9A800" : "#2FA37A"}"><title>${esc(x.p.name)}: ${Math.round(x.cover)} days</title></circle>`; }).join("")}</svg>`;
  }

  function vetting() {
    $("#vq").innerHTML = applicants.map(a => { const s = st.vet[a.id]; const ready = a.checks.every(Boolean);
      return `<div class="vq ${s ? "done" : ""}"><div class="v1"><div><h3>${esc(a.name)}</h3><p>${esc(a.area)} · licence ${esc(a.lic)} · ABDM ${esc(a.hfr)} · stock via ${esc(a.sync)}</p></div>${s ? `<span class="pill ${s === "ok" ? "" : "r"}">${s === "ok" ? "Approved · live" : "Rejected"}</span>` : `<span class="pill ${ready ? "" : "a"}">${ready ? "Ready" : a.checks.filter(Boolean).length + " of 4 checks"}</span>`}</div>
        <div class="checks">${CHK.map((c, i) => `<span class="${a.checks[i] ? "" : "no"}">${c}</span>`).join("")}</div>
        ${s ? "" : `<div class="v3">${ready ? `<button class="btn sm" data-ok="${a.id}">${ICON.check}Approve and go live</button>` : `<button class="btn ghost sm" data-visit="${a.id}">Schedule shop visit</button>`}<button class="btn red sm" data-no="${a.id}">Reject</button></div>`}</div>`; }).join("");
    $$("[data-ok]").forEach(b => b.onclick = () => { st.vet[b.dataset.ok] = "ok"; vetting(); addEv("pub", `${esc(applicants.find(a => a.id === b.dataset.ok).name)} approved and live on Nuvassa Public`); toast(`${ICON.check} Approved. The partner now appears to citizens nearby.`, "ok"); });
    $$("[data-no]").forEach(b => b.onclick = () => { st.vet[b.dataset.no] = "no"; vetting(); toast("Rejected. They can reapply after fixing the gaps."); });
    $$("[data-visit]").forEach(b => b.onclick = () => toast(`${ICON.clock} Shop visit booked for Tuesday 11 AM with the ops team.`, "ok"));
  }

  function quality() {
    const rows = partners.slice().sort((a, b) => S.accuracy(a) - S.accuracy(b)).slice(0, 6);
    const flags = p => p.updatedMin > 1440 ? 2 : S.accuracy(p) < 94 ? 1 : 0;
    $("#qt").innerHTML = `<table class="tbl"><thead><tr><th>Partner</th><th>Accuracy</th><th>Stock</th><th>Reports</th><th></th></tr></thead><tbody>${rows.map(p => `<tr><td><b>${esc(p.name)}</b><span class="s">${esc(p.townName)}</span></td><td><span class="pill ${S.accuracy(p) < 90 ? "r" : S.accuracy(p) < 95 ? "a" : ""}">${S.accuracy(p)}%</span></td><td><span class="s" style="color:${p.updatedMin > 1440 ? "var(--red)" : "inherit"}">${ago(p.updatedMin)}</span></td><td>${flags(p)} this month</td>
      <td style="white-space:nowrap">${st.susp[p.id] ? `<button class="btn ghost sm" data-res="${p.id}">Restore badge</button>` : `<button class="icon" data-call="${p.id}" title="Call">${ICON.phone}</button> <button class="btn red sm" data-sus="${p.id}">Suspend badge</button>`}</td></tr>`).join("")}</tbody></table>`;
    $$("[data-call]").forEach(b => b.onclick = () => toast(`${ICON.phone} Calling ${esc(ph(b.dataset.call).name)} (demo). Logged for the 1-working-day follow-up.`));
    $$("[data-sus]").forEach(b => b.onclick = () => { st.susp[b.dataset.sus] = 1; addEv("warn", `Verified badge suspended for ${esc(ph(b.dataset.sus).name)}`); shell(); toast("Badge suspended. The listing is hidden from citizens until fixed.", "bad"); });
    $$("[data-res]").forEach(b => b.onclick = () => { delete st.susp[b.dataset.res]; shell(); toast(`${ICON.check} Badge restored.`, "ok"); });
  }

  // ---------- live feed: real reservations from the shared store + a few system events
  const sys = [
    ["gov", "Nightly forecast run: 46 PHCs, 12 medicines, 3 new red flags in Palghar", 42],
    ["grd", "Grid match: Amoxicillin from Sai Kripa Chemists to MCGM UHC Chandivali", 35],
    ["gov", "Transfer T-118 confirmed received at PHC Saphale by QR scan", 28],
    ["pub", "Weekly stock-accuracy spot check: 9 partners, 97% average", 17],
  ];
  const extra = [];
  const addEv = (cls, txt) => { extra.unshift([cls, txt, Date.now()]); feed(true); };
  function feed(flash) {
    const res = S.load().slice(0, 8).map(r => ["pub", `${r.via === "whatsapp" ? "WhatsApp" : "App"} reservation · ${esc(r.mname)} at ${esc(r.pname)} · <b>${{ requested: "waiting", ready: "accepted", declined: "declined", picked: "picked up" }[r.status]}</b>${r.rated ? ` · rated ${"★".repeat(r.rated.stars)}` : ""}`, r.at]);
    const all = extra.concat(res, sys.map(([c, t, m]) => [c, t, Date.now() - m * 60000])).sort((a, b) => b[2] - a[2]).slice(0, 14);
    const f = $("#feed"); if (!f) return;
    f.innerHTML = all.map((e, i) => `<div class="ev ${e[0]} ${flash && i === 0 ? "new" : ""}"><i></i><span>${e[1]}</span><time>${new Date(e[2]).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</time></div>`).join("");
    const n = S.load().filter(r => r.status === "requested").length, ln = $("#liveN"); if (ln) ln.textContent = n || "";
  }
  S.onChange(() => feed(true));

  function exportCSV() {
    const rows = [["area", "medicine", "unmet_search_share_pct", "week"]];
    HM.forEach(mid => HA.forEach(a => rows.push([D.towns.find(t => t.id === a).name, med(mid).name, Math.min(99, unmet(mid, a)), "2026-W49"])));
    const blob = new Blob([rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "nuvassa-insights-mumbai-2026-W49.csv"; document.body.appendChild(a); a.click(); a.remove();
    toast(`${ICON.check} Exported area-level data only. No personal data included.`, "ok");
  }

  shell();
  window.DSHQ = { render: shell };
})();
