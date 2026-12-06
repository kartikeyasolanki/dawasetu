/* Shared helpers for DawaSetu Public (citizen app) and the pharmacy partner portal. */
(function () {
  const D = window.DSP;
  const $ = (q, el) => (el || document).querySelector(q);
  const $$ = (q, el) => Array.from((el || document).querySelectorAll(q));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const km = (a, b) => { const R = 6371, t = Math.PI / 180, dLa = (b.lat - a.lat) * t, dLo = (b.lon - a.lon) * t;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)) * 1.25; };
  const med = id => D.meds.find(m => m.id === id);
  const ph = id => D.pharmacies.find(p => p.id === id);
  const level = (p, m) => { const q = p.stock[m.id] || 0; if (q <= 0) return "out"; if (q <= (m.emergency ? 1 : 5)) return "low"; return "in"; };
  const ago = min => min < 60 ? min + " min ago" : min < 1440 ? Math.round(min / 60) + " h ago" : Math.round(min / 1440) + " day" + (min >= 2880 ? "s" : "") + " ago";
  const rs = n => "₹" + Math.round(n).toLocaleString("en-IN");

  // ---- reservations shared between the citizen app and the pharmacy portal (same browser, any tab or frame)
  const KEY = "dsp_reservations_v1", BC = "BroadcastChannel" in window ? new BroadcastChannel("dsp") : null;
  const listeners = [];
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } };
  const save = list => { localStorage.setItem(KEY, JSON.stringify(list)); BC && BC.postMessage({ t: "res" }); listeners.forEach(f => f(list)); };
  const onChange = f => listeners.push(f);
  window.addEventListener("storage", e => { if (e.key === KEY) listeners.forEach(f => f(load())); });
  BC && (BC.onmessage = () => listeners.forEach(f => f(load())));
  const reserve = r => { const list = load(); list.unshift(r); save(list); return r; };
  const update = (id, patch) => { const list = load(); const r = list.find(x => x.id === id); if (r) Object.assign(r, patch); save(list); return r; };
  const partnerAlive = () => { try { return Date.now() - Number(localStorage.getItem("dsp_partner_alive") || 0) < 6000; } catch (e) { return false; } };

  // stock edits from the partner portal are visible to the citizen app
  const SKEY = "dsp_stock_v1";
  const applyStockEdits = () => { try { const e = JSON.parse(localStorage.getItem(SKEY) || "{}"); Object.keys(e).forEach(pid => { const p = ph(pid); if (p) { Object.assign(p.stock, e[pid].stock); p.updatedMin = 0; } }); } catch (x) {} };
  const saveStock = p => { let e = {}; try { e = JSON.parse(localStorage.getItem(SKEY) || "{}"); } catch (x) {} e[p.id] = { stock: p.stock, at: Date.now() }; localStorage.setItem(SKEY, JSON.stringify(e)); BC && BC.postMessage({ t: "stock" }); };
  applyStockEdits();

  // ---- map: SVG of Mumbai (+ neighbouring districts) around a point
  function mapSVG(center, radiusKm, pins, opts) {
    opts = opts || {};
    const W = opts.w || 600, H = opts.h || 420, cos = Math.cos(center.lat * Math.PI / 180);
    const kmPerDeg = 111 * 1.0, scale = Math.min(W, H) / 2 / (radiusKm * 1.15);
    const P = (lat, lon) => [W / 2 + (lon - center.lon) * cos * kmPerDeg * scale, H / 2 - (lat - center.lat) * kmPerDeg * scale];
    const geos = ((window.DS_GEO && DS_GEO.mhDistricts) || []).filter(d => ["Mumbai", "Mumbai Suburban", "Thane", "Raigarh", "Palghar"].includes(d.name)).map(d => d.geom);
    let land = "";
    geos.forEach(g => {
      const polys = g.type === "MultiPolygon" ? g.coordinates : [g.coordinates];
      land += polys.map(poly => poly.map(ring => "M" + ring.map(c => P(c[1], c[0]).map(v => v.toFixed(1)).join(",")).join("L") + "Z").join("")).join("");
    });
    const [cx, cy] = P(center.lat, center.lon), rr = radiusKm / 1.25 * kmPerDeg / 111 * scale;
    const grid = []; for (let i = 0; i < 8; i++) grid.push(`<line x1="${i * W / 7}" y1="0" x2="${i * W / 7}" y2="${H}"/>`, `<line x1="0" y1="${i * H / 7}" x2="${W}" y2="${i * H / 7}"/>`);
    const pinSVG = pins.map(p => { const [x, y] = P(p.lat, p.lon); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) return "";
      return `<g class="pin ${p.cls || ""}" data-id="${p.id}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><circle class="halo" r="14"/><path d="M0,-2 C-9,-14 -9,-24 0,-24 C9,-24 9,-14 0,-2Z" class="drop"/><circle cy="-16" r="3.6" class="dot"/>${p.label ? `<text y="-30" text-anchor="middle">${esc(p.label)}</text>` : ""}</g>`; }).join("");
    return `<svg class="mapsvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Map of pharmacies near you">
      <rect width="${W}" height="${H}" class="sea"/><g class="grid">${grid.join("")}</g>
      <path d="${land}" class="land" fill-rule="evenodd"/>
      <circle cx="${cx}" cy="${cy}" r="${rr.toFixed(1)}" class="ring"/>
      ${pinSVG}
      <g transform="translate(${cx},${cy})" class="me"><circle r="16" class="mepulse"/><circle r="7" class="medot"/></g>
    </svg>`;
  }

  const ICON = {
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
    pin: '<svg viewBox="0 0 24 24"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    nav: '<svg viewBox="0 0 24 24"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    bag: '<svg viewBox="0 0 24 24"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
    user: '<svg viewBox="0 0 24 24"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    alert: '<svg viewBox="0 0 24 24"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
    snow: '<svg viewBox="0 0 24 24"><line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/></svg>',
    rx: '<svg viewBox="0 0 24 24"><path d="M6 4h6a4 4 0 0 1 0 8H6z"/><path d="M6 4v16"/><path d="m11 12 8 8"/><path d="m19 12-8 8"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    sync: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 21v-5h5"/><path d="M21 3v5h-5"/></svg>',
    store: '<svg viewBox="0 0 24 24"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/></svg>',
    trend: '<svg viewBox="0 0 24 24"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  };
  window.DSPS = { $, $$, esc, km, med, ph, level, ago, rs, load, save, reserve, update, onChange, partnerAlive, saveStock, applyStockEdits, mapSVG, ICON };
})();
