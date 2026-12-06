/* DawaSetu Public demo data. All pharmacies, people, IDs and stock are synthetic (made up for the demo). */
(function () {
  let s = 20261206; const R = () => (s = (s * 16807) % 2147483647, (s - 1) / 2147483646);
  const pick = a => a[Math.floor(R() * a.length)];
  const towns = [
    { id: "powai", name: "Powai", lat: 19.1176, lon: 72.9060, dense: 6 },
    { id: "andheri", name: "Andheri West", lat: 19.1364, lon: 72.8296, dense: 6 },
    { id: "bandra", name: "Bandra West", lat: 19.0596, lon: 72.8295, dense: 5 },
    { id: "dadar", name: "Dadar", lat: 19.0178, lon: 72.8478, dense: 5 },
    { id: "kurla", name: "Kurla", lat: 19.0726, lon: 72.8845, dense: 5 },
    { id: "ghatkopar", name: "Ghatkopar", lat: 19.0860, lon: 72.9081, dense: 4 },
    { id: "borivali", name: "Borivali", lat: 19.2307, lon: 72.8567, dense: 4 },
    { id: "malad", name: "Malad", lat: 19.1874, lon: 72.8484, dense: 4 },
    { id: "dharavi", name: "Dharavi", lat: 19.0380, lon: 72.8538, dense: 2 },
    { id: "colaba", name: "Colaba", lat: 18.9067, lon: 72.8147, dense: 1 },
  ];
  // Generic medicines; mrp = typical branded price per strip/unit, ja = Jan Aushadhi style generic price
  const meds = [
    { id: "para", name: "Paracetamol 650 mg", form: "strip of 15", mrp: 33, ja: 15, rx: false, cat: "Fever & pain", alt: ["Dolo-type 650", "Calpol-type"] },
    { id: "amox", name: "Amoxicillin 500 mg", form: "strip of 10", mrp: 98, ja: 42, rx: true, cat: "Antibiotic" },
    { id: "azi", name: "Azithromycin 500 mg", form: "strip of 3", mrp: 72, ja: 28, rx: true, cat: "Antibiotic" },
    { id: "metf", name: "Metformin 500 mg", form: "strip of 20", mrp: 46, ja: 12, rx: true, cat: "Diabetes" },
    { id: "glim", name: "Glimepiride 2 mg", form: "strip of 15", mrp: 115, ja: 24, rx: true, cat: "Diabetes" },
    { id: "insr", name: "Human Insulin 40 IU/ml (10 ml vial)", form: "vial, keep cold", mrp: 178, ja: 128, rx: true, cat: "Diabetes", cold: true, emergency: true },
    { id: "amlo", name: "Amlodipine 5 mg", form: "strip of 15", mrp: 52, ja: 9, rx: true, cat: "Blood pressure" },
    { id: "telm", name: "Telmisartan 40 mg", form: "strip of 15", mrp: 128, ja: 23, rx: true, cat: "Blood pressure" },
    { id: "ator", name: "Atorvastatin 10 mg", form: "strip of 15", mrp: 120, ja: 21, rx: true, cat: "Heart" },
    { id: "salb", name: "Salbutamol inhaler 100 mcg", form: "200 puffs", mrp: 160, ja: 76, rx: true, cat: "Asthma", emergency: true },
    { id: "mont", name: "Montelukast 10 mg", form: "strip of 10", mrp: 190, ja: 36, rx: true, cat: "Asthma & allergy" },
    { id: "cetz", name: "Cetirizine 10 mg", form: "strip of 10", mrp: 22, ja: 6, rx: false, cat: "Allergy" },
    { id: "pant", name: "Pantoprazole 40 mg", form: "strip of 15", mrp: 160, ja: 28, rx: false, cat: "Acidity" },
    { id: "ondn", name: "Ondansetron 4 mg", form: "strip of 10", mrp: 60, ja: 14, rx: true, cat: "Vomiting" },
    { id: "ors", name: "ORS sachet (WHO formula)", form: "sachet", mrp: 22, ja: 9, rx: false, cat: "Diarrhoea" },
    { id: "zinc", name: "Zinc 20 mg (child)", form: "strip of 10", mrp: 30, ja: 8, rx: false, cat: "Diarrhoea" },
    { id: "ifa", name: "Iron-Folic Acid", form: "strip of 10", mrp: 28, ja: 7, rx: false, cat: "Pregnancy" },
    { id: "levo", name: "Levothyroxine 50 mcg", form: "bottle of 100", mrp: 150, ja: 70, rx: true, cat: "Thyroid" },
    { id: "ibu", name: "Ibuprofen 400 mg", form: "strip of 15", mrp: 30, ja: 10, rx: false, cat: "Fever & pain" },
    { id: "asv", name: "Anti-Snake Venom (10 ml)", form: "vial", mrp: 620, ja: 620, rx: true, cat: "Emergency", emergency: true, cold: true },
    { id: "adr", name: "Adrenaline 1 mg/ml injection", form: "ampoule", mrp: 18, ja: 18, rx: true, cat: "Emergency", emergency: true },
    { id: "act", name: "Artemether-Lumefantrine (malaria)", form: "pack of 24", mrp: 140, ja: 60, rx: true, cat: "Malaria" },
  ];
  const first = ["Shree Sai", "Om", "Aarogya", "Sai Kripa", "Jai Ambe", "Navjeevan", "Sanjeevani", "Mahalaxmi", "Ganesh", "Siddhivinayak", "Krishna", "Swami Samarth", "Lifeline", "Dhanvantari", "Shubham", "Kalpataru", "Parth", "Mauli", "Shivam", "Apna"];
  const last = ["Medical", "Chemists", "Medicals & General", "Pharmacy", "Medico", "Drug House", "Health Mart"];
  const area = { powai: ["Hiranandani Gardens", "IIT Main Gate Road", "Chandivali", "Saki Vihar Road", "Raheja Vihar"], andheri: ["Lokhandwala", "Four Bungalows", "Versova Road", "SV Road", "DN Nagar"], bandra: ["Hill Road", "Linking Road", "Pali Naka", "Bandstand"], dadar: ["Gokhale Road", "Ranade Road", "Dadar TT", "Shivaji Park"], kurla: ["LBS Marg", "Station Road", "Nehru Nagar", "BKC Road"], ghatkopar: ["Pant Nagar", "Rajawadi", "MG Road", "Garodia Nagar"], borivali: ["IC Colony", "Chandavarkar Road", "Shimpoli"], malad: ["Marve Road", "Evershine Nagar", "SV Road"], dharavi: ["90 Feet Road", "Sion-Dharavi Link Road"], colaba: ["Colaba Causeway"] };
  const pharmacies = []; let n = 0;
  towns.forEach(t => {
    for (let i = 0; i < t.dense; i++) {
      n++;
      const ja = (n % 7 === 3);
      const name = ja ? "Jan Aushadhi Kendra, " + pick(area[t.id]) : pick(first) + " " + pick(last);
      const lat = t.lat + (R() - .5) * (t.dense > 4 ? .03 : .022), lon = t.lon + (R() - .5) * (t.dense > 4 ? .028 : .02);
      const stale = n === 11 || n === 29;
      const ph = {
        id: "PH-" + String(n).padStart(3, "0"), name, town: t.id, townName: t.name, addr: pick(area[t.id]) + ", " + t.name,
        lat, lon, janAushadhi: ja, open24: n % 9 === 0, opens: "08:30", closes: n % 9 === 0 ? "24 hrs" : pick(["22:00", "22:30", "23:00", "21:30"]),
        rating: (4 + R() * .9).toFixed(1), since: pick(["Nov 2026", "Dec 2026", "Oct 2026"]),
        licence: "MH-MUM-" + (20 + Math.floor(R() * 5)) + "B-" + (100000 + Math.floor(R() * 899999)),
        hfr: "IN27" + String(Math.floor(R() * 1e8)).padStart(8, "0"),
        hpr: "71-" + String(Math.floor(R() * 1e4)).padStart(4, "0") + "-" + String(Math.floor(R() * 1e4)).padStart(4, "0") + "-" + String(Math.floor(R() * 1e4)).padStart(4, "0"),
        pharmacist: pick(["Ms. Priya Patil", "Mr. Rahul Vartak", "Ms. Sneha Raut", "Mr. Amit Gharat", "Ms. Komal Bhoir", "Mr. Nikhil Mhatre", "Ms. Rutuja Naik", "Mr. Sagar Pawar"]),
        phone: "+91 9" + String(Math.floor(R() * 1e9)).padStart(9, "0").replace(/(\d{4})(\d{5})/, "$1 $2"),
        updatedMin: stale ? 1500 + Math.floor(R() * 900) : 2 + Math.floor(R() * 70), sync: R() < .6 ? "billing" : "app",
        stock: {}
      };
      meds.forEach(m => {
        let base = m.emergency ? (R() < (t.dense > 4 ? .35 : .15) ? 1 + Math.floor(R() * 4) : 0) : (R() < .14 ? 0 : Math.floor(R() * 60));
        if (ja && !m.emergency) base = R() < .2 ? 0 : 10 + Math.floor(R() * 80);
        if (m.cold && !ja && R() < .3) base = 0;
        ph.stock[m.id] = base;
      });
      pharmacies.push(ph);
    }
  });
  // demo pharmacy for the partner portal: make it reliably stocked for the story
  const demo = pharmacies.find(p => p.town === "powai" && !p.janAushadhi);
  demo.name = "Sai Kripa Chemists"; demo.addr = "Hiranandani Gardens, Powai"; demo.updatedMin = 3; demo.sync = "billing"; demo.pharmacist = "Ms. Priya Patil";
  demo.stock.insr = 3; demo.stock.salb = 4; demo.stock.para = 46; demo.stock.amox = 18; demo.stock.metf = 40; demo.stock.mont = 0;
  window.DSP = { towns, meds, pharmacies, demoPharmacy: demo.id, today: "6 Dec 2026", synthetic: true };
})();
