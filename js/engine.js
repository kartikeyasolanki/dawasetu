/*
 * DawaSetu engine (JavaScript) - the same algorithm as engine/rebalance.py,
 * so the app can re-plan live when a slider moves. Works in the browser and in Node.
 *
 * Steps:  forecast -> risk -> find needs & spares -> match nearest donors (FEFO)
 *         -> purchase order for what sharing can't fix -> vehicle routes -> simulate
 */
(function (root) {
  "use strict";
  const DEFAULTS = { horizon: 14, safety: 7, donorKeep: 7, maxKm: 35, roadFactor: 1.35,
                     cutoffDays: 45, minDays: 3, kmPerLitre: 10, fuelPrice: 95, co2PerLitre: 2.64 };
  const WEEKDAY = [0.30, 1.25, 1.10, 1.00, 1.00, 0.95, 0.90];   // Sun..Sat (JS getDay order)
  const DEPOT = { id: "DDS", name: "District Drug Store, Palghar", lat: 19.697, lon: 72.765 };

  // ---------- helpers ----------
  function km(a, b, roadFactor) {                     // road distance ~ straight line x factor
    const R = 6371, rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h)) * (roadFactor || 1);
  }
  const sum = (arr, f) => arr.reduce((s, x) => s + (f ? f(x) : x), 0);
  const clone = (o) => JSON.parse(JSON.stringify(o));

  // Units that will expire before they can be used, if a centre uses `rate` per day (first-expiry-first-out)
  function projectedWaste(batches, rate) {
    const bs = batches.filter(b => b.qty > 0).sort((a, b) => a.exp - b.exp);
    let day = 0, waste = 0;
    for (const b of bs) {
      if (b.exp <= 0) { waste += b.qty; continue; }
      const start = Math.max(day, 0);
      const usable = Math.max(0, Math.min(b.qty, (b.exp - start) * rate));
      waste += b.qty - usable;
      day = start + usable / Math.max(rate, 1e-9);
    }
    return waste;
  }

  // ---------- 1. forecast: daily rate for each centre x medicine under a scenario ----------
  function forecastRates(data, sc) {
    const month = sc.month;                           // 0..11, month the horizon falls in
    const rates = {};
    for (const p of data.phcs) {
      rates[p.id] = {};
      data.meds.forEach((m, mi) => {
        let r = data.base[p.id][mi] * m.season[month];          // de-seasonalised base x seasonal index
        const boost = (sc.multipliers || []).find(x => x.medIdx.includes(mi) && x.phcIds.includes(p.id));
        if (boost) r *= boost.factor;
        rates[p.id][mi] = r;
      });
    }
    return rates;
  }

  // ---------- 2. status of every centre x medicine ----------
  function assess(data, stock, rates, prm, sc) {
    const out = {};
    for (const p of data.phcs) {
      out[p.id] = {};
      data.meds.forEach((m, mi) => {
        const bs = stock[p.id][mi], rate = rates[p.id][mi];
        const onHand = sum(bs, b => b.qty);
        const waste = projectedWaste(bs, rate);
        const effective = onHand - waste;
        const cover = rate > 0 ? effective / rate : 999;
        const cut = sc.monsoon && p.cutoff;
        const target = rate * ((cut ? prm.cutoffDays : prm.horizon) + prm.safety);
        const keep = rate * ((cut ? prm.cutoffDays : prm.horizon) + prm.safety + prm.donorKeep);
        out[p.id][mi] = { onHand, waste, effective, cover, rate,
                          need: Math.max(0, target - effective),
                          spare: Math.max(0, effective - keep) + waste,
                          status: cover < prm.horizon ? "red" : cover < prm.horizon + prm.safety ? "amber" : "green" };
      });
    }
    return out;
  }

  // ---------- 3. match needs to nearest spares (first-expiry-first-out) ----------
  function planTransfers(data, stockIn, rates, prm, sc) {
    const stock = clone(stockIn);
    const transfers = [], orders = [];
    const byId = Object.fromEntries(data.phcs.map(p => [p.id, p]));
    data.meds.forEach((m, mi) => {
      const st = assess(data, stock, rates, prm, sc);
      const need = {}, spare = {};
      for (const p of data.phcs) { need[p.id] = st[p.id][mi].need; spare[p.id] = st[p.id][mi].spare; }
      const receivers = data.phcs.filter(p => need[p.id] >= 1)
        .sort((a, b) => st[a.id][mi].cover - st[b.id][mi].cover || a.id.localeCompare(b.id));
      for (const r of receivers) {
        const donors = data.phcs
          .filter(d => d.id !== r.id && spare[d.id] >= 1)
          .map(d => ({ d, dist: km(d, r, prm.roadFactor) }))
          .filter(x => x.dist <= prm.maxKm)
          .sort((a, b) => a.dist - b.dist || a.d.id.localeCompare(b.d.id));
        for (const { d, dist } of donors) {
          if (need[r.id] < 1) break;
          let want = Math.floor(Math.min(need[r.id], spare[d.id]));
          // skip tiny shipments: worth a trip only if it covers >= minDays of the receiver's demand
          if (want < 1 || want < rates[r.id][mi] * prm.minDays) continue;
          const rRate = rates[r.id][mi];
          const sent = [];
          // give earliest-expiring batches first, but only what the receiver can use before expiry
          const bs = stock[d.id][mi].filter(b => b.qty > 0).sort((a, b) => a.exp - b.exp);
          for (const b of bs) {
            if (want < 1) break;
            const usableByReceiver = Math.floor(rRate * b.exp * 0.9);
            const q = Math.min(b.qty, want, usableByReceiver);
            if (q < 1) continue;
            b.qty -= q; want -= q;
            sent.push({ batch: b.batch, qty: q, exp: b.exp });
            stock[r.id][mi].push({ batch: b.batch, qty: q, exp: b.exp });
          }
          const qty = sum(sent, s => s.qty);
          if (qty < 1) continue;
          need[r.id] -= qty; spare[d.id] -= qty;
          transfers.push({ med: mi, from: d.id, to: r.id, qty, km: Math.round(dist * 10) / 10,
                           batches: sent, nearExpiry: sent.some(s => s.exp <= 75) });
        }
        if (need[r.id] >= 1) orders.push({ med: mi, to: r.id, qty: Math.ceil(need[r.id]) });
      }
      // Expiry rescue: stock that will expire unused moves to a busier centre that can use it in time
      for (const d of data.phcs) {
        const dRate = rates[d.id][mi];
        const bs = stock[d.id][mi].filter(b => b.qty > 0).sort((a, b) => a.exp - b.exp);
        let day = 0;
        for (const b of bs) {                                   // how much of each batch will go to waste here?
          const usable = Math.max(0, Math.min(b.qty, (b.exp - day) * dRate));
          day += usable / Math.max(dRate, 1e-9);
          let waste = Math.floor(b.qty - usable);
          if (waste < rates[d.id][mi] * prm.minDays || waste < 1) continue;
          const cands = data.phcs.filter(r => r.id !== d.id)
            .map(r => ({ r, dist: km(d, r, prm.roadFactor) })).filter(x => x.dist <= prm.maxKm)
            .sort((a, c) => a.dist - c.dist || a.r.id.localeCompare(c.r.id));
          for (const { r, dist } of cands) {
            if (waste < 1) break;
            const rRate = rates[r.id][mi];
            const earlier = sum(stock[r.id][mi].filter(x => x.exp <= b.exp), x => x.qty);
            const room = Math.floor(rRate * b.exp * 0.85 - earlier);
            const q = Math.min(waste, room);
            if (q < rRate * prm.minDays || q < 1) continue;
            b.qty -= q; waste -= q;
            stock[r.id][mi].push({ batch: b.batch, qty: q, exp: b.exp });
            transfers.push({ med: mi, from: d.id, to: r.id, qty: q, km: Math.round(dist * 10) / 10,
                             batches: [{ batch: b.batch, qty: q, exp: b.exp }], nearExpiry: true, rescue: true });
          }
        }
      }
    });
    return { transfers, orders, stockAfter: stock };
  }

  // ---------- 4. vehicle routes: pick up at donors, drop at receivers, from the district store ----------
  function planRoutes(data, transfers, prm) {
    const byId = Object.fromEntries(data.phcs.map(p => [p.id, p]));
    byId[DEPOT.id] = DEPOT;
    const d = (a, b) => km(byId[a], byId[b], prm.roadFactor);
    // naive: every transfer is its own trip  store -> donor -> receiver -> store
    const naiveKm = sum(transfers, t => d(DEPOT.id, t.from) + d(t.from, t.to) + d(t.to, DEPOT.id));
    // grouped: combine all pickups and drops by pair, then nearest-neighbour with pickup-before-drop
    const jobs = {};
    for (const t of transfers) { const k = t.from + ">" + t.to; (jobs[k] = jobs[k] || { from: t.from, to: t.to, items: [] }).items.push(t); }
    let pending = Object.values(jobs);
    const trips = []; const MAX_TRIP = 180;
    while (pending.length) {
      let here = DEPOT.id, dist = 0; const stops = [DEPOT.id]; const carrying = []; const done = [];
      while (true) {
        const cands = [];
        for (const j of pending) if (!carrying.includes(j) && !done.includes(j)) cands.push({ j, at: j.from, kind: "pick" });
        for (const j of carrying) cands.push({ j, at: j.to, kind: "drop" });
        if (!cands.length) break;
        cands.sort((a, b) => d(here, a.at) - d(here, b.at) || a.at.localeCompare(b.at));
        const c = cands.find(c => c.kind === "drop" || dist + d(here, c.at) + d(c.at, c.j.to) + d(c.j.to, DEPOT.id) <= MAX_TRIP);
        if (!c) break;
        dist += d(here, c.at); here = c.at;
        if (stops[stops.length - 1] !== here) stops.push(here);
        if (c.kind === "pick") carrying.push(c.j); else { carrying.splice(carrying.indexOf(c.j), 1); done.push(c.j); }
      }
      if (!done.length) {                               // a single far job: take it anyway
        const j = pending[0]; stops.push(j.from, j.to); dist = d(DEPOT.id, j.from) + d(j.from, j.to); here = j.to; done.push(j);
      }
      dist += d(here, DEPOT.id); stops.push(DEPOT.id);
      trips.push({ stops, km: Math.round(dist), jobs: done.length });
      pending = pending.filter(j => !done.includes(j));
    }
    const routeKm = sum(trips, t => t.km);
    const litresSaved = Math.max(0, naiveKm - routeKm) / prm.kmPerLitre;
    return { trips, routeKm, naiveKm: Math.round(naiveKm), kmSaved: Math.round(naiveKm - routeKm),
             litresSaved: Math.round(litresSaved), fuelRsSaved: Math.round(litresSaved * prm.fuelPrice),
             co2KgSaved: Math.round(litresSaved * prm.co2PerLitre) };
  }

  // ---------- 5. simulate the next `horizon` days (expected demand, first-expiry-first-out) ----------
  function simulate(data, stockIn, rates, prm, sc) {
    const stock = clone(stockIn);
    let stockoutDays = 0, unmetUnits = 0, patients = 0, oop = 0, expired = 0;
    const perPhc = {};
    const start = new Date(sc.date);
    for (let day = 0; day < prm.horizon; day++) {
      const wd = WEEKDAY[new Date(start.getTime() + day * 864e5).getDay()];
      for (const p of data.phcs) {
        data.meds.forEach((m, mi) => {
          const bs = stock[p.id][mi].sort((a, b) => a.exp - b.exp);
          for (const b of bs) if (b.qty > 0 && b.exp <= day) { expired += b.qty * m.govt; b.qty = 0; }
          let demand = rates[p.id][mi] * wd;
          for (const b of bs) { if (demand <= 0) break; const q = Math.min(b.qty, demand); b.qty -= q; demand -= q; }
          if (demand > 1e-6) {
            stockoutDays++; unmetUnits += demand;
            const pt = demand / m.upp; patients += pt; oop += demand * m.retail;
            perPhc[p.id] = (perPhc[p.id] || 0) + pt;
          }
        });
      }
    }
    return { stockoutDays, patients: Math.round(patients), oop: Math.round(oop), unmetUnits: Math.round(unmetUnits), perPhc };
  }

  function wasteValue(data, stock, rates) {           // Rs of medicine projected to expire unused
    let v = 0;
    for (const p of data.phcs) data.meds.forEach((m, mi) => { v += projectedWaste(stock[p.id][mi], rates[p.id][mi]) * m.govt; });
    return Math.round(v);
  }

  // ---------- run everything for one scenario ----------
  function run(data, scenario, params) {
    const prm = Object.assign({}, DEFAULTS, params || {});
    const sc = scenario;
    const stock0 = sc.stockAdjust ? sc.stockAdjust(clone(data.stock)) : data.stock;
    const rates = forecastRates(data, sc);
    const before = assess(data, stock0, rates, prm, sc);
    const plan = planTransfers(data, stock0, rates, prm, sc);
    const after = assess(data, plan.stockAfter, rates, prm, sc);
    const routes = planRoutes(data, plan.transfers, prm);
    const simBefore = simulate(data, stock0, rates, prm, sc);
    const simAfter = simulate(data, plan.stockAfter, rates, prm, sc);
    const wasteBefore = wasteValue(data, stock0, rates), wasteAfter = wasteValue(data, plan.stockAfter, rates);
    const orderValue = Math.round(sum(plan.orders, o => o.qty * data.meds[o.med].govt));
    return { prm, rates, before, after, transfers: plan.transfers, orders: plan.orders, orderValue,
             stockAfter: plan.stockAfter, routes, simBefore, simAfter, wasteBefore, wasteAfter };
  }

  const E = { run, km, projectedWaste, forecastRates, assess, planTransfers, planRoutes, simulate, DEFAULTS, DEPOT };
  if (typeof module !== "undefined" && module.exports) module.exports = E; else root.DSEngine = E;
})(typeof window !== "undefined" ? window : globalThis);
