/* DawaSetu demo scenarios: every situation the system handles. All numbers synthetic. */
(function (root) {
  function talukaIds(data, talukas) { return data.phcs.filter(p => talukas.includes(p.taluka)).map(p => p.id); }
  function medIdx(data, names) { return names.map(n => data.meds.findIndex(m => m.name.startsWith(n))); }
  function build(data) {
    return [
      { id: "routine", icon: "⚖️", title: "Routine imbalance", date: data.today, month: 11, monsoon: false,
        story: "A normal December day. Some centres are nearly empty while others hold months of stock.",
        multipliers: [] },
      { id: "outbreak", icon: "🚨", title: "Diarrhoea outbreak · Talasari", date: data.today, month: 11, monsoon: false,
        story: "ASHA workers report a diarrhoea cluster in Talasari. ORS and zinc demand triples, fever medicine rises 50%.",
        multipliers: [{ phcIds: talukaIds(data, ["Talasari"]), medIdx: medIdx(data, ["ORS", "Zinc"]), factor: 3 },
                      { phcIds: talukaIds(data, ["Talasari"]), medIdx: medIdx(data, ["Paracetamol"]), factor: 1.5 }] },
      { id: "monsoon", icon: "🌧️", title: "Monsoon cut-off prep · 1 June", date: "2027-06-01", month: 5, monsoon: true,
        story: "Roads to 11 interior centres in Mokhada, Jawhar, Vikramgad, Wada and Dahanu wash out for weeks. Stock them for 45 days before the rains.",
        multipliers: [] },
      { id: "expiry", icon: "⏳", title: "Expiry rescue", date: data.today, month: 11, monsoon: false,
        story: "Batches expiring within 75 days sit at low-use centres. Move them to busy centres that will use them in time.",
        multipliers: [], expiryFocus: true,
        stockAdjust: function (stock) {
          // quiet urban centres were over-supplied with short-dated stock (synthetic)
          const quiet = talukaIds(data, ["Vasai", "Palghar"]).slice(0, 8);
          const ix = medIdx(data, ["Amoxicillin", "Azithromycin", "ORS", "Iron-Folic", "Metformin"]);
          quiet.forEach((p, k) => ix.forEach((i, j) => {
            const rate = data.base[p][i] * data.meds[i].season[11];
            stock[p][i].push({ batch: "EXP" + (k * 10 + j), qty: Math.round(rate * 70), exp: 30 + ((k + j) % 4) * 10 });
          }));
          return stock;
        } },
      { id: "shortage", icon: "📉", title: "District-wide shortage", date: data.today, month: 11, monsoon: false,
        story: "The state supply of Amoxicillin and Paracetamol was delayed. Sharing covers part of the gap; DawaSetu orders only the rest.",
        multipliers: [],
        stockAdjust: function (stock) {
          const ix = medIdx(data, ["Amoxicillin", "Paracetamol"]);
          for (const p in stock) for (const i of ix) for (const b of stock[p][i]) b.qty = Math.floor(b.qty * 0.35);
          return stock;
        } },
    ];
  }
  const S = { build };
  if (typeof module !== "undefined" && module.exports) module.exports = S; else root.DSScenarios = S;
})(typeof window !== "undefined" ? window : globalThis);
