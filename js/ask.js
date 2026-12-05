/* Ask DawaSetu: a chat panel that answers questions about the current district plan.
   Online: sends the question plus a short summary of the plan to the DawaSetu server (DS_CONFIG.askEndpoint),
   which calls Claude with the key kept secret on the server. Offline or if the server is unreachable:
   answers from the plan itself with a built-in rule engine, so the demo never goes blank. */
(function () {
  "use strict";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const history = [];

  // ---------- compact plan summary (sent to the server as context, and used by the offline engine) ----------
  function summary() {
    const D = DS.D, r = DS.result(), sc = DS.scenario(), applied = DS.state.applied;
    const st = applied ? r.after : r.before;
    const reds = [];
    for (const p of D.phcs) D.meds.forEach((m, i) => { const x = st[p.id][i]; if (x.status === "red") reds.push({ p, i, cover: x.cover }); });
    reds.sort((a, b) => a.cover - b.cover);
    const redsBefore = D.phcs.reduce((s, p) => s + D.meds.filter((m, i) => r.before[p.id][i].status === "red").length, 0);
    const redsAfter = D.phcs.reduce((s, p) => s + D.meds.filter((m, i) => r.after[p.id][i].status === "red").length, 0);
    return { D, r, sc, applied, st, reds, redsBefore, redsAfter };
  }
  function contextText() {
    const { D, r, sc, applied, reds, redsBefore, redsAfter } = summary();
    const top = reds.slice(0, 12).map(x => `${x.p.name} (${x.p.taluka}) ${D.meds[x.i].name}: ${Math.max(0, x.cover).toFixed(1)} days`).join("; ");
    const tr = r.transfers.slice().sort((a, b) => b.qty * D.meds[b.med].retail - a.qty * D.meds[a.med].retail).slice(0, 10)
      .map(t => `${t.qty} ${D.meds[t.med].unit}s ${D.meds[t.med].name} ${DS.phc(t.from).name} → ${DS.phc(t.to).name} (${t.km} km${t.rescue ? ", expiry rescue" : ""})`).join("; ");
    return [
      `District: Palghar, Maharashtra. ${D.phcs.length} primary health centres (real names), 12 essential medicines. Stock and usage are SYNTHETIC demo data. Today: ${D.today}.`,
      `Scenario: ${sc.title}. ${sc.story || ""}`,
      `Plan applied on screen: ${applied ? "yes" : "no (showing today's position)"}.`,
      `Centre-medicine pairs at stock-out risk (under 7 days of cover): ${redsBefore} before the plan, ${redsAfter} after.`,
      `Transfers in plan: ${r.transfers.length} (${r.transfers.filter(t => t.rescue).length} near-expiry rescues). New purchase orders only for the remaining gap: ${r.orders.length} lines worth ${DS.rs(r.orderValue)}.`,
      `Next 14 days, simulated: patients turned away ${DS.fmt(r.simBefore.patients)} → ${DS.fmt(r.simAfter.patients)}; families' out-of-pocket spend ${DS.rs(r.simBefore.oop)} → ${DS.rs(r.simAfter.oop)}; stock-out days ${DS.fmt(r.simBefore.stockoutDays)} → ${DS.fmt(r.simAfter.stockoutDays)}; medicine expiring unused ${DS.rs(r.wasteBefore)} → ${DS.rs(r.wasteAfter)}.`,
      `Delivery: ${r.routes.trips.length} van runs from the District Drug Store, ${DS.fmt(r.routes.routeKm)} km instead of ${DS.fmt(r.routes.naiveKm)} km with one trip per transfer; saves ${DS.fmt(r.routes.litresSaved)} L diesel, ${DS.rs(r.routes.fuelRsSaved)}, ${DS.fmt(r.routes.co2KgSaved)} kg CO2.`,
      `Method: monthly seasonality learned from 24 months of usage, backtest error ${D.backtestMAPE}% (median APE). Forecast horizon ${r.prm.horizon} days + ${r.prm.safety} days safety. Donors keep ${r.prm.horizon + r.prm.safety + r.prm.donorKeep} days for themselves. Max transfer distance ${r.prm.maxKm} km. First-expiry-first-out; a receiver only gets batches it can use before expiry. Monsoon cut-off centres are stocked for ${r.prm.cutoffDays} days.`,
      `Most urgent now: ${top || "none"}.`,
      `Largest transfers: ${tr || "plan not built yet"}.`,
      (DS.state.reports || []).length ? `ASHA outbreak reports: ${DS.state.reports.map(x => `${x.symptom} in ${x.taluka}, ${x.cases} cases`).join("; ")}.` : "",
    ].filter(Boolean).join("\n");
  }

  // ---------- offline rule engine ----------
  function findPhc(q) { return DS.D.phcs.find(p => new RegExp("\\b" + p.name.toLowerCase().replace(/\s+/g, "\\s*") + "\\b").test(q)); }
  function findMed(q) {
    const keys = [["paracetamol", "fever tab", "crocin"], ["amoxicillin", "amox"], ["azithro"], ["metformin", "diabet"], ["amlodipine", "bp", "blood pressure"],
      ["ors", "rehydration"], ["zinc"], ["ifa", "iron", "folic"], ["albendazole", "deworm"], ["malaria", "act"], ["cetirizine", "allerg"], ["snake", "asv", "venom"]];
    const i = keys.findIndex(ks => ks.some(k => new RegExp("\\b" + k).test(q)));
    return i;
  }
  function offline(qRaw) {
    const q = qRaw.toLowerCase();
    const { D, r, sc, applied, st, reds, redsBefore, redsAfter } = summary();
    const p = findPhc(q), mi = findMed(q);
    if (p) {
      const rows = D.meds.map((m, i) => ({ m, i, b: r.before[p.id][i], a: r.after[p.id][i] })).sort((x, y) => x.b.cover - y.b.cover);
      const inc = r.transfers.filter(t => t.to === p.id), out = r.transfers.filter(t => t.from === p.id);
      const worst = rows.slice(0, 3).map(x => `${x.m.name}: ${Math.max(0, x.b.cover).toFixed(0)} days now${applied ? `, ${Math.max(0, x.a.cover).toFixed(0)} after the plan` : ""}`).join("\n• ");
      return `${p.name} PHC (${p.taluka} taluka${p.cutoff ? ", cut off in monsoon" : ""}).\nLowest stock:\n• ${worst}\n` +
        (inc.length ? `\nReceives ${inc.length} transfer${inc.length > 1 ? "s" : ""}, e.g. ${inc[0].qty} ${D.meds[inc[0].med].name} from ${DS.phc(inc[0].from).name} (${inc[0].km} km).` : "") +
        (out.length ? `\nSends ${out.length} transfer${out.length > 1 ? "s" : ""}, e.g. ${out[0].qty} ${D.meds[out[0].med].name} to ${DS.phc(out[0].to).name}.` : "") +
        (!inc.length && !out.length ? "\nNo transfers needed for this centre in the current plan." : "");
    }
    if (mi >= 0) {
      const m = D.meds[mi];
      const short = D.phcs.filter(x => st[x.id][mi].status === "red").map(x => x.name);
      const tr = r.transfers.filter(t => t.med === mi), od = r.orders.filter(o => o.med === mi);
      return `${m.name}: ${short.length} centre${short.length === 1 ? "" : "s"} under 7 days of cover ${applied ? "after the plan" : "today"}${short.length ? " (" + short.slice(0, 6).join(", ") + (short.length > 6 ? "…" : "") + ")" : ""}.\n` +
        `The plan moves ${DS.fmt(tr.reduce((s, t) => s + t.qty, 0))} ${m.unit}s in ${tr.length} transfers and orders ${DS.fmt(od.reduce((s, o) => s + o.qty, 0))} new ${m.unit}s only where no neighbour can spare them.\n` +
        `Demand this month is ${Math.round(m.season[+D.today.slice(5, 7) - 1] * 100)}% of an average month (learned seasonality).`;
    }
    if (/run out|stock.?out|short|urgent|risk|red|worst|critical/.test(q)) {
      return `${applied ? "After the plan" : "Today"}, ${reds.length} centre–medicine pairs have under 7 days of cover (${redsBefore} before → ${redsAfter} after rebalancing).\nMost urgent:\n• ` +
        reds.slice(0, 5).map(x => `${x.p.name}: ${D.meds[x.i].name}, ${Math.max(0, x.cover).toFixed(1)} days`).join("\n• ");
    }
    if (/save|impact|patient|benefit|money|out.of.pocket|value|roi|worth/.test(q)) {
      return `Over the next 14 days (simulated, synthetic data):\n• Patients turned away: ${DS.fmt(r.simBefore.patients)} → ${DS.fmt(r.simAfter.patients)}\n• Families' out-of-pocket spend: ${DS.rs(r.simBefore.oop)} → ${DS.rs(r.simAfter.oop)}\n• Medicine expiring unused: ${DS.rs(r.wasteBefore)} → ${DS.rs(r.wasteAfter)}\n• Van km: ${DS.fmt(r.routes.naiveKm)} → ${DS.fmt(r.routes.routeKm)} (${DS.fmt(r.routes.litresSaved)} L diesel saved)`;
    }
    if (/buy|order|purchase|procure|tender/.test(q)) {
      return `DawaSetu shares first and buys last. In "${sc.title}" it plans ${r.transfers.length} transfers between neighbours and raises ${r.orders.length} purchase-order lines worth ${DS.rs(r.orderValue)} for the gap sharing cannot cover. The Logistics view lists every line and exports a CSV.`;
    }
    if (/route|van|km|diesel|fuel|co2|deliver|truck|vehicle/.test(q)) {
      return `${r.routes.trips.length} van runs start at the District Drug Store and pick up before they drop off. Total ${DS.fmt(r.routes.routeKm)} km versus ${DS.fmt(r.routes.naiveKm)} km if each transfer were a separate trip, saving ${DS.fmt(r.routes.litresSaved)} L of diesel (${DS.rs(r.routes.fuelRsSaved)}) and ${DS.fmt(r.routes.co2KgSaved)} kg of CO2.`;
    }
    if (/expir|waste|fefo|date/.test(q)) {
      return `DawaSetu sends the batch that expires first, and only to a centre that will use it before its date. Medicine expiring unused falls from ${DS.rs(r.wasteBefore)} to ${DS.rs(r.wasteAfter)}; ${r.transfers.filter(t => t.rescue).length} transfers are pure expiry rescues.`;
    }
    if (/monsoon|rain|cut.?off|flood/.test(q)) {
      const cut = D.phcs.filter(x => x.cutoff).map(x => x.name);
      return `${cut.length} centres (${cut.join(", ")}) lose road access in the monsoon. In the "Monsoon prep" scenario DawaSetu stocks them for ${r.prm.cutoffDays} days before June, using spare stock from neighbours first.`;
    }
    if (/forecast|predict|season|accura|model|how.*work|algorithm|ml|ai\b/.test(q)) {
      return `1. Learn each medicine's monthly pattern from 24 months of usage (backtest error ${D.backtestMAPE}%).\n2. Forecast each centre's next 14 days, raised for outbreaks or ASHA reports.\n3. Find centres short of 21 days and neighbours with more than they need.\n4. Match the nearest donor first, oldest batch first, within ${r.prm.maxKm} km.\n5. Order new stock only for what is left, then plan van routes.`;
    }
    if (/data|real|synthetic|fake|source/.test(q)) {
      return `The ${D.phcs.length} health-centre names and talukas are real (Maharashtra Public Health Department list) and the map uses official Survey of India boundaries. Stock, usage and prices are synthetic for this demo; the Integrations view shows how real e-Aushadhi or CSV data plugs in.`;
    }
    if (/asha|outbreak|report|diarr|fever|dengue/.test(q)) {
      return `An ASHA worker can report a cluster of cases from the phone app. DawaSetu raises the forecast for the matching medicines in that taluka (for diarrhoea: ORS and zinc) and re-plans the district in seconds.`;
    }
    if (/team|who|built|made/.test(q)) {
      const t = (window.DS_CONFIG || {}).team || {};
      return `DawaSetu was built by ${t.lead || "the team"} (team lead)${t.members ? ", " + t.members.join(" and ") : ""}, ${t.institute || "IIM Mumbai"}.`;
    }
    if (/hi|hello|namaste|hey/.test(q)) return "Namaste! Ask me about any centre (e.g. “Talwada”), any medicine (e.g. “ORS”), stock-outs, savings, routes or how the forecast works.";
    return `I answer from the current plan. Try:\n• “Which centres will run out first?”\n• “What happens at Saiwan?”\n• “Where is ORS short?”\n• “How much does this save?”\n• “How does the forecast work?”`;
  }

  // ---------- server call (Claude via the DawaSetu proxy) ----------
  async function online(q) {
    const ep = (window.DS_CONFIG || {}).askEndpoint;
    if (!ep || !navigator.onLine) return null;
    const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 20000);
    try {
      const res = await fetch(ep, { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({ question: q, context: contextText(), history: history.slice(-6), lang: DS.state.lang || "en" }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.answer) return { text: null, note: j.error ? "server: " + j.error : "server status " + res.status };
      return { text: j.answer };
    } catch (e) { return { text: null, note: location.protocol === "file:" ? "opened from a file, not the website" : "could not reach the Claude server (" + (e.name === "AbortError" ? "timed out" : "blocked by network or browser") + ")" }; } finally { clearTimeout(tm); }
  }

  function mount(host, mode) {
    if (document.getElementById("askPanel")) return;
    const fab = document.createElement("button"); fab.className = "askfab"; fab.id = "askFab";
    fab.innerHTML = '<span class="spark">✦</span><span class="lbl">Ask DawaSetu</span>';
    const p = document.createElement("div"); p.className = "ask"; p.id = "askPanel";
    p.innerHTML = `<div class="hd"><img src="icons/logo-mark-light.svg" alt="" style="width:26px;height:26px"><div style="flex:1"><b>Ask DawaSetu</b><div style="font-size:11px;opacity:.75" id="askMode"></div></div><button class="iconbtn" id="askX" style="color:#fff;background:transparent;border:0;font-size:20px" aria-label="Close">×</button></div>
      <div class="msgs" id="askMsgs"></div>
      <div class="sugg" id="askSugg"></div>
      <form id="askForm"><input type="text" id="askIn" placeholder="Ask about a centre, a medicine, savings…" autocomplete="off" maxlength="400"><button class="btn primary" type="submit">Send</button></form>`;
    host.appendChild(fab); host.appendChild(p);
    const msgs = p.querySelector("#askMsgs"), inp = p.querySelector("#askIn");
    const modeEl = p.querySelector("#askMode");
    const setMode = () => { modeEl.textContent = (window.DS_CONFIG || {}).askEndpoint && navigator.onLine ? "Claude · answers from this district plan" : "Offline mode · answers from this district plan"; };
    setMode(); window.addEventListener("online", setMode); window.addEventListener("offline", setMode);
    const add = (who, html) => { const d = document.createElement("div"); d.className = "msg " + who; d.innerHTML = html; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d; };
    const sugg = ["Which centres will run out first?", "How much does this save?", "Where is ORS short?", "How does the forecast work?", "Is this real data?"];
    p.querySelector("#askSugg").innerHTML = sugg.map(s => `<button type="button">${s}</button>`).join("");
    p.querySelectorAll("#askSugg button").forEach(b => b.onclick = () => ask(b.textContent));
    add("ai", "Namaste! I can explain the current plan for Palghar district: any health centre, any medicine, savings, routes or the method.");
    let busy = false;
    async function ask(q) {
      q = q.trim(); if (!q || busy) return; busy = true; inp.value = "";
      add("me", esc(q));
      const t = add("ai", '<span class="typing"><span></span><span></span><span></span></span>');
      let res = await online(q), src;
      if (res && res.text) src = "Claude · from this plan";
      else { const why = res && res.note ? " · " + res.note : ""; res = { text: offline(q) }; src = "Offline answer · from this plan" + why; console.warn("[Ask DawaSetu] offline fallback" + why); }
      t.innerHTML = esc(res.text) + `<span class="src">${src}</span>`;
      history.push({ role: "user", content: q }, { role: "assistant", content: res.text.slice(0, 1200) });
      msgs.scrollTop = msgs.scrollHeight; busy = false;
      DS.log(mode === "phone" ? "Pharmacist" : "District officer", "Asked DawaSetu", q.slice(0, 80));
    }
    p.querySelector("#askForm").onsubmit = e => { e.preventDefault(); ask(inp.value); };
    fab.onclick = () => { p.classList.toggle("on"); if (p.classList.contains("on")) setTimeout(() => inp.focus(), 200); };
    p.querySelector("#askX").onclick = () => p.classList.remove("on");
  }
  window.DSAsk = { mount, offline, contextText };
})();
