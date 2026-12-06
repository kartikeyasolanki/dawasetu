/* DawaSetu on WhatsApp: a scripted demo of the WhatsApp Business bot, on the same synthetic data and reservation store as the app. */
(function () {
  const D = window.DSP, S = window.DSPS, { $, esc, km, med, ph, level, rs } = S;
  const chat = $("#chat"), quick = $("#quick");
  const ctx = { town: null, pendingMed: null, options: null, rxPending: null, lang: "en", mine: new Set() };
  const now = () => new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  const scroll = () => { chat.scrollTop = chat.scrollHeight; };
  const bubble = (html, who) => { const d = document.createElement("div"); d.className = "b " + who; d.innerHTML = html + `<time>${now()}</time>`; chat.appendChild(d); scroll(); return d; };
  let q = Promise.resolve();
  const say = (html, delay) => { q = q.then(() => new Promise(res => { const t = document.createElement("div"); t.className = "typing"; t.innerHTML = "<i></i><i></i><i></i>"; chat.appendChild(t); scroll(); $("#wastat").textContent = "typing…";
    setTimeout(() => { t.remove(); $("#wastat").textContent = "online"; bubble(html, "in"); res(); }, delay || 750); })); return q; };
  const chips = list => { quick.innerHTML = list.map(c => `<button>${esc(c)}</button>`).join(""); quick.querySelectorAll("button").forEach(b => b.onclick = () => send(b.textContent)); };
  const hi = txt => /[ऀ-ॿ]/.test(txt);
  const L = (en, h) => ctx.lang === "hi" ? h : en;

  function nearby(mid, town, r) {
    const t = D.towns.find(x => x.id === town);
    return D.pharmacies.map(p => ({ p, d: km(t, p) })).filter(x => x.d <= r && level(x.p, med(mid)) !== "out" && x.p.updatedMin < 1440).sort((a, b) => a.d - b.d).slice(0, 3);
  }
  function answer(mid) {
    const m = med(mid), t = D.towns.find(x => x.id === ctx.town);
    const r0 = m.emergency ? 10 : 5; let r = r0, list = nearby(mid, ctx.town, r);
    if (!list.length) { r = 25; list = nearby(mid, ctx.town, r); }
    if (!list.length) { ctx.options = null; return say(L(`Sorry, no verified pharmacy within 25 km of ${esc(t.name)} has *${esc(m.name)}* right now.\nReply *NOTIFY* and I'll message you the moment a partner restocks.`, `माफ़ कीजिए, ${esc(t.name)} के 25 km में अभी किसी सत्यापित फ़ार्मेसी में *${esc(m.name)}* नहीं है।\n*NOTIFY* लिखें, स्टॉक आते ही हम बताएँगे।`).replace(/\*(.+?)\*/g, "<b>$1</b>")); }
    ctx.options = list.map(x => ({ pid: x.p.id, mid }));
    const rows = list.map((x, i) => { const price = x.p.janAushadhi ? m.ja : m.mrp, q = x.p.stock[mid];
      return `<div><b>${i + 1}. ${esc(x.p.name)}</b> · ${x.d.toFixed(1)} km<br>${q <= 5 ? "🟠 " + L(`only ${q} left`, `सिर्फ़ ${q} बचे`) : "🟢 " + L("in stock", "उपलब्ध")} · ${rs(price)} · ${x.p.open24 ? L("open 24 h", "24 घंटे खुला") : L("till ", "") + x.p.closes + L("", " तक")} · ✓ ${S.accuracy(x.p)}%</div>`; }).join("");
    return say(`${L(`*${esc(m.name)}* near ${esc(t.name)}${r > r0 ? ` (widened to ${r} km)` : ""}:`, `${esc(t.name)} के पास *${esc(m.name)}*${r > r0 ? ` (${r} km तक)` : ""}:`)}<div class="card">${rows}</div>${L(`Reply *1*, *2* or *3* to reserve.${m.rx ? " This medicine needs a prescription; I'll ask for your ABHA consent." : ""}${m.ja < m.mrp ? `\n💡 Generic at Jan Aushadhi: ${rs(m.ja)} instead of ${rs(m.mrp)}.` : ""}`, `रिज़र्व करने के लिए *1*, *2* या *3* लिखें।${m.rx ? " इसके लिए पर्ची चाहिए; हम ABHA सहमति माँगेंगे।" : ""}`)}`.replace(/\*(.+?)\*/g, "<b>$1</b>"));
  }
  function reserve(opt, rxOk) {
    const p = ph(opt.pid), m = med(opt.mid);
    if (m.rx && !rxOk) { ctx.rxPending = opt; return say(L(`🔒 *${esc(m.name)}* needs a prescription.\nI found one in your ABHA (91-4417-…-5836): MCGM UHC Powai, Dr. A. Kulkarni, 2 Dec 2026.\nReply *YES* to share it with ${esc(p.name)} for 24 hours, for dispensing only (DPDP Act consent).`, `🔒 *${esc(m.name)}* के लिए पर्ची चाहिए।\nआपके ABHA में पर्ची मिली: MCGM UHC Powai, 2 Dec 2026।\n${esc(p.name)} के साथ 24 घंटे के लिए साझा करने को *YES* लिखें।`).replace(/\*(.+?)\*/g, "<b>$1</b>")); }
    const price = p.janAushadhi ? m.ja : m.mrp;
    const r = S.reserve({ id: "R" + Date.now().toString().slice(-6), at: Date.now(), pid: p.id, pname: p.name, paddr: p.addr, mid: m.id, mname: m.name, qty: 1, amount: price, mode: "pickup", who: "WhatsApp user ·•••410", abha: m.rx ? "91-4417-2290-5836" : null, rx: m.rx, status: "requested", via: "whatsapp" });
    ctx.mine.add(r.id); ctx.options = null;
    say(L(`✅ Request sent to *${esc(p.name)}*, ${esc(p.addr)}.\nThey accept within 15 minutes and hold it for 2 hours. I'll message you here.`, `✅ *${esc(p.name)}* को अनुरोध भेजा।\n15 मिनट में स्वीकार करेंगे और 2 घंटे रखेंगे। हम यहीं बताएँगे।`).replace(/\*(.+?)\*/g, "<b>$1</b>"));
    if (!S.partnerAlive()) setTimeout(() => { const cur = S.load().find(x => x.id === r.id); if (cur && cur.status === "requested") S.update(r.id, { status: "ready", code: String(1000 + Math.floor(Math.random() * 8999)), holdTill: Date.now() + 7200000 }); }, 6000);
  }
  function sos() {
    const t = D.towns.find(x => x.id === (ctx.town || "powai"));
    const list = D.pharmacies.map(p => ({ p, d: km(t, p) })).filter(x => S.isOpen(x.p) && x.p.updatedMin < 1440).sort((a, b) => a.d - b.d).slice(0, 3);
    return say(`🚨 <b>${L("Emergency", "आपातकाल")}</b>\n${L("Call", "कॉल करें")} <b>108</b> ${L("for an ambulance first.", "एम्बुलेंस के लिए।")}<div class="card">${list.map(x => `<div><b>${esc(x.p.name)}</b> · ${x.d.toFixed(1)} km · ${x.p.open24 ? "24 h" : L("open till ", "") + x.p.closes}<br>📞 ${esc(x.p.phone)}</div>`).join("")}<div><b>Municipal General Hospital, Ghatkopar</b> · casualty 24 h</div></div>`);
  }
  function photo() {
    bubble(S.SAMPLE_RX, "out");
    const t = ctx.town || "powai"; ctx.town = t;
    const found = ["metf", "amlo", "pant"], town = D.towns.find(x => x.id === t);
    const best = D.pharmacies.map(p => ({ p, d: km(town, p) })).filter(x => found.every(id => level(x.p, med(id)) !== "out") && x.p.updatedMin < 1440).sort((a, b) => a.d - b.d)[0];
    say(L("📄 Reading your prescription…", "📄 आपकी पर्ची पढ़ रहे हैं…"), 600);
    if (!best) return say(L("I read 3 medicines but no single partner has all of them nearby.", "3 दवाएँ मिलीं, पर कोई एक फ़ार्मेसी सब नहीं रखती।"), 1400);
    ctx.options = [{ pid: best.p.id, mid: "metf", all: true }];
    say(`${L("I found 3 medicines:", "3 दवाएँ मिलीं:")}<div class="card"><div>💊 Metformin 500 mg · 1-0-1 × 30 d</div><div>💊 Amlodipine 5 mg · 0-0-1 × 30 d</div><div>💊 Pantoprazole 40 mg · 1-0-0 × 14 d</div></div>${L(`All 3 are in stock at <b>${esc(best.p.name)}</b>, ${best.d.toFixed(1)} km. Reply <b>1</b> to reserve all.`, `तीनों <b>${esc(best.p.name)}</b> (${best.d.toFixed(1)} km) पर उपलब्ध। सब रिज़र्व करने को <b>1</b> लिखें।`)}\n<i style="color:#667781;font-size:12px">${L("Demo: every photo is read as the sample prescription.", "डेमो: हर फ़ोटो को नमूना पर्ची माना जाता है।")}</i>`, 1600);
  }

  function send(txt) {
    txt = String(txt || "").trim(); if (!txt) return;
    if (txt === "📷 Prescription photo") return photo();
    bubble(esc(txt), "out"); $("#msg").value = "";
    if (hi(txt)) ctx.lang = "hi"; else if (/[a-z]{3}/i.test(txt)) ctx.lang = "en";
    const v = txt.toLowerCase();
    if (/^(sos|emergency|help me)|आपात|इमरजेंसी/.test(v)) return sos();
    if (/^(yes|haan|हाँ|हां|ha)\b/.test(v) && ctx.rxPending) { const o = ctx.rxPending; ctx.rxPending = null; return reserve(o, true); }
    if (/^[123]$/.test(v) && ctx.options && ctx.options[+v - 1]) {
      const o = ctx.options[+v - 1];
      if (o.all) { const p = ph(o.pid), amt = 2 * med("metf").mrp + 2 * med("amlo").mrp + med("pant").mrp;
        const r = S.reserve({ id: "R" + Date.now().toString().slice(-6), at: Date.now(), pid: p.id, pname: p.name, paddr: p.addr, mid: "metf", mname: "Prescription: Metformin, Amlodipine, Pantoprazole", qty: 1, amount: amt, mode: "pickup", who: "WhatsApp user ·•••410", abha: "91-4417-2290-5836", rx: true, status: "requested", via: "whatsapp" });
        ctx.mine.add(r.id); ctx.options = null;
        if (!S.partnerAlive()) setTimeout(() => { const c = S.load().find(x => x.id === r.id); if (c && c.status === "requested") S.update(r.id, { status: "ready", code: String(1000 + Math.floor(Math.random() * 8999)), holdTill: Date.now() + 7200000 }); }, 6000);
        return say(L(`✅ Whole prescription sent to <b>${esc(p.name)}</b> with your ABHA consent. Total about ${rs(amt)}. I'll message you when it's ready.`, `✅ पूरी पर्ची <b>${esc(p.name)}</b> को भेजी। कुल लगभग ${rs(amt)}।`)); }
      return reserve(o);
    }
    if (/^notify/.test(v)) return say(L("🔔 Done. I'll message you here when a partner nearby restocks it.", "🔔 ठीक है, स्टॉक आते ही बताएँगे।"));
    const m = S.parseMed(txt), t = S.parseTown(txt);
    if (t) ctx.town = t;
    if (m) { if (!ctx.town) { ctx.pendingMed = m; return say(L(`Which area are you in? For example: <b>Powai</b>, <b>Andheri</b>, <b>Kurla</b>. You can also share your location.`, `आप किस इलाके में हैं? जैसे <b>पवई</b>, <b>अंधेरी</b>, <b>कुर्ला</b>।`)); } return answer(m); }
    if (t && ctx.pendingMed) { const pm = ctx.pendingMed; ctx.pendingMed = null; return answer(pm); }
    if (t) return say(L(`Got it, ${esc(D.towns.find(x => x.id === t).name)}. Which medicine do you need?`, `ठीक है, ${esc(D.towns.find(x => x.id === t).name)}। कौन सी दवा चाहिए?`));
    if (/^(hi|hello|hey|namaste|नमस्ते|menu)/.test(v)) return greet();
    return say(L(`I didn't find a medicine in that. Try a generic name like <b>metformin</b>, or a need like <b>fever</b>, <b>sugar</b>, <b>BP</b>. Type <b>SOS</b> for an emergency.`, `दवा का नाम नहीं मिला। जैसे <b>बुखार</b>, <b>शुगर</b>, <b>बीपी</b> लिखें। आपातकाल के लिए <b>SOS</b>।`));
  }
  function greet() {
    return say(`Namaste 🙏 I'm <b>DawaSetu</b>.\nTell me a medicine and your area, and I'll find a verified pharmacy that has it right now.\n\n• <i>insulin Powai</i>\n• <i>मुझे बुखार की दवा चाहिए, अंधेरी</i>\n• 📷 send a prescription photo\n• <b>SOS</b> for an emergency`, 500);
  }

  // pharmacy accepted or declined in the Partner portal -> message here
  const seen = {};
  S.onChange(list => list.forEach(r => { if (!ctx.mine.has(r.id) || seen[r.id] === r.status) return; seen[r.id] = r.status;
    if (r.status === "ready") say(L(`✅ <b>${esc(r.pname)}</b> accepted.\nPickup code: <b style="font-size:20px;letter-spacing:.15em">${r.code}</b>\nHeld till ${new Date(r.holdTill).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}. Show the code at the counter.`, `✅ <b>${esc(r.pname)}</b> ने स्वीकार किया।\nकोड: <b style="font-size:20px;letter-spacing:.15em">${r.code}</b>\nकाउंटर पर कोड दिखाएँ।`), 400);
    if (r.status === "declined") say(L(`${esc(r.pname)} couldn't hold it. Send the medicine name again and I'll offer the next nearest partner.`, `${esc(r.pname)} नहीं रख पाए। दवा का नाम फिर लिखें, अगली फ़ार्मेसी बताएँगे।`), 400);
    if (r.status === "picked") say(L(`Thanks for picking it up. Was the medicine there as shown? Reply <b>👍</b> or <b>👎</b>.`, `दवा मिल गई? <b>👍</b> या <b>👎</b> लिखें।`), 400);
  }));

  $("#bar").onsubmit = e => { e.preventDefault(); send($("#msg").value); };
  $("#att").onclick = () => photo();
  chat.innerHTML = `<div class="day">Today</div>`;
  chips(["insulin Powai", "मुझे बुखार की दवा चाहिए, अंधेरी", "📷 Prescription photo", "SOS", "metformin Kurla"]);
  greet();
  window.DSPWa = { send };
})();
