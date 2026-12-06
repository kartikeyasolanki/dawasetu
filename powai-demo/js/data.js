/* DawaSetu Public demo data. ALL SYNTHETIC: pharmacy names, people, IDs, stock and prices are made up for the demo.
   Area: Powai and Andheri East, Mumbai. Coordinates are approximate neighbourhood points, not real shops. */
(function () {
  // Seeded random so every visitor sees the same demo
  let seed = 20261206;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const pick = (a) => a[Math.floor(rnd() * a.length)];

  const HOME = { name: "IIM Mumbai, Powai", lat: 19.1350, lng: 72.8998 };

  // Medicines: generic name, strength, form, common search words, MRP (approx, per strip/unit), Jan Aushadhi price (approx), prescription?
  const MEDS = [
    ["paracetamol-500", "Paracetamol 500 mg", "Tablet · strip of 10", ["paracetamol", "crocin", "fever", "pcm", "bukhar"], 20, 8, false],
    ["paracetamol-650", "Paracetamol 650 mg", "Tablet · strip of 15", ["dolo", "dolo 650", "paracetamol", "fever"], 34, 12, false],
    ["ors", "ORS (WHO formula)", "Sachet · 21 g", ["ors", "electral", "dehydration", "loose motion", "diarrhoea"], 22, 10, false],
    ["zinc-20", "Zinc 20 mg", "Dispersible tablet · strip of 10", ["zinc", "diarrhoea", "children"], 30, 12, false],
    ["cetirizine-10", "Cetirizine 10 mg", "Tablet · strip of 10", ["cetirizine", "allergy", "cold", "sneezing"], 22, 6, false],
    ["ibuprofen-400", "Ibuprofen 400 mg", "Tablet · strip of 15", ["ibuprofen", "brufen", "pain", "body ache"], 28, 9, false],
    ["azithromycin-500", "Azithromycin 500 mg", "Tablet · strip of 3", ["azithromycin", "azithral", "antibiotic", "azee"], 72, 30, true],
    ["amoxicillin-500", "Amoxicillin 500 mg", "Capsule · strip of 10", ["amoxicillin", "mox", "antibiotic"], 90, 32, true],
    ["amox-clav-625", "Amoxicillin + Clavulanic acid 625 mg", "Tablet · strip of 10", ["augmentin", "amoxyclav", "antibiotic", "clavam"], 210, 75, true],
    ["pantoprazole-40", "Pantoprazole 40 mg", "Tablet · strip of 15", ["pantoprazole", "pan 40", "acidity", "gas"], 150, 25, true],
    ["omeprazole-20", "Omeprazole 20 mg", "Capsule · strip of 15", ["omeprazole", "acidity", "omez"], 60, 18, true],
    ["metformin-500", "Metformin 500 mg", "Tablet · strip of 20", ["metformin", "diabetes", "sugar", "glycomet"], 35, 12, true],
    ["glimepiride-1", "Glimepiride 1 mg", "Tablet · strip of 10", ["glimepiride", "diabetes", "amaryl"], 60, 15, true],
    ["insulin-glargine", "Insulin glargine 100 IU/ml", "Pen · 3 ml", ["insulin", "glargine", "lantus", "diabetes"], 720, 0, true],
    ["amlodipine-5", "Amlodipine 5 mg", "Tablet · strip of 15", ["amlodipine", "bp", "blood pressure", "amlong"], 45, 8, true],
    ["telmisartan-40", "Telmisartan 40 mg", "Tablet · strip of 15", ["telmisartan", "telma", "bp", "blood pressure"], 120, 20, true],
    ["losartan-50", "Losartan 50 mg", "Tablet · strip of 15", ["losartan", "bp", "blood pressure"], 85, 18, true],
    ["atorvastatin-10", "Atorvastatin 10 mg", "Tablet · strip of 15", ["atorvastatin", "cholesterol", "atorva"], 110, 16, true],
    ["levothyroxine-50", "Levothyroxine 50 mcg", "Tablet · bottle of 100", ["thyroid", "thyronorm", "eltroxin", "levothyroxine"], 170, 60, true],
    ["salbutamol-inhaler", "Salbutamol 100 mcg inhaler", "Inhaler · 200 doses", ["asthma", "asthalin", "inhaler", "salbutamol", "breathless"], 160, 70, true],
    ["montelukast-10", "Montelukast 10 mg", "Tablet · strip of 10", ["montelukast", "montair", "allergy", "asthma"], 190, 30, true],
    ["ondansetron-4", "Ondansetron 4 mg", "Tablet · strip of 10", ["ondansetron", "vomiting", "emeset", "nausea"], 60, 14, true],
    ["domperidone-10", "Domperidone 10 mg", "Tablet · strip of 10", ["domperidone", "vomiting", "domstal"], 40, 10, true],
    ["oseltamivir-75", "Oseltamivir 75 mg", "Capsule · strip of 10", ["tamiflu", "oseltamivir", "flu", "swine flu", "h1n1"], 650, 0, true],
    ["doxycycline-100", "Doxycycline 100 mg", "Capsule · strip of 10", ["doxycycline", "antibiotic", "leptospirosis"], 70, 20, true],
    ["vitamin-d3-60k", "Vitamin D3 60,000 IU", "Capsule · strip of 4", ["vitamin d", "d3", "uprise", "calcirol"], 120, 30, false],
    ["iron-folic", "Ferrous sulphate + Folic acid", "Tablet · strip of 10", ["iron", "folic", "anaemia", "pregnancy"], 30, 6, false],
    ["calcium-d3", "Calcium 500 mg + Vitamin D3", "Tablet · strip of 15", ["calcium", "shelcal", "bones"], 110, 25, false],
    ["adrenaline-1mg", "Adrenaline 1 mg/ml injection", "Ampoule · 1 ml", ["adrenaline", "epinephrine", "anaphylaxis", "allergic reaction"], 25, 0, true],
    ["cough-dxm", "Dextromethorphan cough syrup", "Bottle · 100 ml", ["cough", "syrup", "dry cough", "khansi"], 115, 40, false],
  ].map(([id, name, form, words, mrp, jak, rx]) => ({ id, name, form, words, mrp, jak, rx, emergency: id === "adrenaline-1mg" }));

  // Fictional pharmacies (names made up; not real shops)
  const AREAS = [
    ["Hiranandani Gardens", 19.1168, 72.9098], ["Raheja Vihar, Chandivali", 19.1212, 72.8968], ["IIT Market, Powai", 19.1252, 72.9164],
    ["Panchkutir, Powai", 19.1212, 72.9196], ["Chandivali", 19.1103, 72.9006], ["Saki Vihar Road", 19.1159, 72.8936],
    ["Saki Naka", 19.1036, 72.8885], ["Marol", 19.1177, 72.8806], ["MIDC Andheri East", 19.1191, 72.8722],
    ["JB Nagar", 19.1093, 72.8661], ["Kanjurmarg West", 19.1301, 72.9336], ["Vikhroli West", 19.1112, 72.9271],
  ];
  const NAMES = ["Lakeview Chemists", "Seva Medicals", "Sahyadri Pharmacy", "Kalpataru Medical", "Vihar Wellness Chemist",
    "Navjeevan Pharmacy", "Aarogya Medical Stores", "Sanjeevani Chemists", "Mitra Medicos", "Om Sai Wellness",
    "Prakash Medical Hall", "CarePoint Pharmacy", "Apna Dawakhana", "Shubh Health Chemist", "Ganga Medical Agency",
    "Sunrise Pharmacy", "Kamal Chemists", "Shanti Medical", "Tulsi Pharmacy", "Pragati Medicos", "Krishna Medical Store", "Mahalaxmi Chemists"];
  const PHARMACISTS = ["R. Patil", "S. Iyer", "A. Shaikh", "P. Deshpande", "M. Kulkarni", "N. Rao", "F. Khan", "V. Nair", "K. Joshi",
    "T. D'Souza", "H. Mehta", "G. Pillai", "D. Sawant", "L. Fernandes", "B. Pawar", "C. Menon", "J. Gupta", "Y. Chavan", "Z. Ansari", "U. Shetty", "I. Bhosale", "O. Kamat"];

  const PHARMACIES = NAMES.map((name, i) => {
    const a = AREAS[i % AREAS.length];
    const lat = a[1] + (rnd() - 0.5) * 0.005, lng = a[2] + (rnd() - 0.5) * 0.005;
    const open24 = i === 2 || i === 9;
    const d = (n) => String(Math.floor(rnd() * 10 ** n)).padStart(n, "0");
    return {
      id: "DSP-" + String(i + 1).padStart(3, "0"), name, area: a[0], lat, lng,
      hours: open24 ? "Open 24 hours" : pick(["8 am – 11 pm", "9 am – 10 pm", "8:30 am – 10:30 pm", "9 am – 11 pm"]),
      open24, delivery: rnd() < 0.45, phone: "+91 22 " + d(4) + " " + d(4),
      hfr: "IN27" + d(8), licence: "MH-MZ5-" + d(6), gst: "27" + "AAB" + "PD" + d(4) + "Q1Z" + d(1),
      pharmacist: PHARMACISTS[i], hpr: "71-" + d(4) + "-" + d(4) + "-" + d(4),
      verifiedOn: "2026-1" + Math.floor(rnd() * 2) + "-" + String(1 + Math.floor(rnd() * 28)).padStart(2, "0"),
      plan: pick(["Starter", "Growth", "Growth", "Pro"]), rating: (4 + rnd() * 0.9).toFixed(1),
      stale: i === 6 || i === 15, // didn't update today: stock hidden (playbook rule P3)
    };
  });

  const JAK = [
    { id: "JAK-1", name: "Jan Aushadhi Kendra (demo), Powai", lat: 19.1221, lng: 72.9118, hours: "9 am – 9 pm" },
    { id: "JAK-2", name: "Jan Aushadhi Kendra (demo), Saki Naka", lat: 19.1062, lng: 72.8917, hours: "9 am – 9 pm" },
  ];

  // Base stock: status per pharmacy × medicine, and minutes since last update
  const STOCK = {};
  PHARMACIES.forEach((p) => {
    STOCK[p.id] = {};
    const mins = p.stale ? 1700 + Math.floor(rnd() * 900) : 3 + Math.floor(rnd() * 170);
    MEDS.forEach((m) => {
      let r = rnd();
      if (m.emergency || m.id === "insulin-glargine" || m.id === "oseltamivir-75") r = r * 0.6 + 0.4; // scarcer
      const s = r < 0.66 ? "in" : r < 0.84 ? "low" : "out";
      STOCK[p.id][m.id] = { s, qty: s === "in" ? 20 + Math.floor(rnd() * 80) : s === "low" ? 1 + Math.floor(rnd() * 6) : 0, mins: mins + Math.floor(rnd() * 20) };
    });
  });

  // Demo citizen (synthetic) behind the mock ABHA login
  const DEMO_CITIZEN = { name: "Ananya Kulkarni", abha: "91-4417-2930-6624", address: "ananya.k@abdm", yob: 1994, gender: "F", phone: "+91 98XXX XX241" };

  window.DSP_DATA = { HOME, MEDS, PHARMACIES, JAK, STOCK, DEMO_CITIZEN };
})();
