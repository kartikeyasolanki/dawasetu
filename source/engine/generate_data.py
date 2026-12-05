"""
DawaSetu - Step 1: generate the SYNTHETIC demo data for Palghar district.

Real:      the 46 PHC names and their talukas (Maharashtra DHS list),
           the district map, the 12 medicines (all on India's essential list).
Synthetic: every stock, usage and expiry number. Locations are approximate.

Output: data/phcs.csv, data/medicines.csv, data/usage_daily.csv (2 years),
        data/batches.csv (today's stock, by batch with expiry date)
Run:    python generate_data.py
"""
import json, math
import numpy as np
import pandas as pd
from shapely import wkt
from shapely.geometry import Point
from phc_list import PHCS, KNOWN

rng = np.random.default_rng(2026)
TODAY = pd.Timestamp("2026-12-05")
palghar = wkt.loads(open("palghar.wkt").read())

# ---------- 1. Health centres ----------
# Approximate taluka headquarters; PHCs are placed around them, inside the district border.
TALUKA_HQ = {"Dahanu": (19.97, 72.78), "Talasari": (20.13, 72.93), "Jawhar": (19.91, 73.23),
             "Mokhada": (19.93, 73.34), "Vikramgad": (19.80, 73.10), "Wada": (19.65, 73.14),
             "Palghar": (19.70, 72.79), "Vasai": (19.42, 72.86)}
# Rough known spots (approximate) to make the map look right
HINTS = {"Kelwa Mahim": (19.62, 72.75), "Satpati": (19.72, 72.71), "Tarapur": (19.85, 72.70),
         "Saphale": (19.58, 72.82), "Chinchani": (19.89, 72.70), "Gholwad": (20.08, 72.76),
         "Agashi": (19.47, 72.78), "Sopara": (19.42, 72.80), "Nirmal": (19.44, 72.79),
         "Kaman": (19.38, 72.92), "Navghar": (19.36, 72.85), "Parol": (19.43, 73.00),
         "Bhatane": (19.47, 72.97), "Chandansar": (19.41, 72.84), "Ganjad": (20.02, 72.90),
         "Saiwan": (19.92, 72.93), "Ashagad": (19.99, 72.76), "Aina": (20.05, 72.84),
         "Tawa": (19.95, 72.85), "Dhundalwadi": (20.06, 72.95), "Chandrapada": (19.93, 72.80),
         "Khodala": (19.84, 73.41), "Ase": (19.92, 73.38), "Washala": (19.99, 73.32), "Morhanda": (19.88, 73.30),
         "Jamsar": (19.86, 73.22), "Sakharshet": (19.95, 73.18), "Sakur": (19.88, 73.26), "Nandgaon": (19.97, 73.24),
         "Kurze": (19.76, 73.06), "Talwada": (19.84, 73.07), "Malwada": (19.78, 73.14),
         "Kudus": (19.58, 73.11), "Parali": (19.69, 73.20), "Khanivali": (19.62, 73.18), "Gorha": (19.66, 73.08),
         "Dandi": (19.77, 72.71), "Durves": (19.74, 72.86), "Edvan": (19.66, 72.73),
         "Maswan": (19.73, 72.92), "Murbe": (19.80, 72.71), "Somta": (19.81, 72.83)}
# Interior PHCs whose roads are often cut off in the monsoon (illustrative)
MONSOON_CUTOFF = {"Khodala", "Ase", "Washala", "Morhanda", "Jamsar", "Sakharshet", "Sakur",
                  "Talwada", "Malwada", "Parali", "Dhundalwadi"}

rows = []
for taluka, names in PHCS.items():
    for name in names:
        lat, lon = KNOWN.get(name) or HINTS.get(name) or TALUKA_HQ[taluka]
        # nudge slightly so no two dots overlap, and keep the point inside the district
        for _ in range(50):
            la, lo = lat + rng.normal(0, 0.006), lon + rng.normal(0, 0.006)
            if palghar.contains(Point(lo, la)):
                break
        rows.append({"phc_id": f"PHC-{len(rows)+1:02d}", "phc": name, "taluka": taluka,
                     "lat": round(la, 4), "lon": round(lo, 4),
                     "population": int(rng.integers(22000, 52000)),
                     "monsoon_cutoff": name in MONSOON_CUTOFF,
                     "location_precision": "exact (PS Talasari site)" if name in KNOWN else "approximate"})
phcs = pd.DataFrame(rows)

# ---------- 2. Medicines (all on India's National List of Essential Medicines) ----------
# season = monthly demand multipliers Jan..Dec
FLAT = [1] * 12
med_rows = [
 # name, unit, base units/day per 30k people, units per patient, govt Rs/unit, retail Rs/unit, season
 ("Paracetamol 500 mg", "tablet", 130, 10, 0.25, 1.5, [0.9,.85,.85,.9,.95,1.05,1.3,1.35,1.25,1.0,.9,.9]),
 ("Amoxicillin 500 mg", "capsule", 45, 15, 1.4, 6.5, [1.0,.95,.9,.85,.85,1.0,1.2,1.25,1.15,1.0,1.0,1.05]),
 ("Azithromycin 500 mg", "tablet", 14, 3, 6.0, 25.0, [1.05,1.0,.9,.85,.85,1.0,1.15,1.2,1.1,1.0,1.0,1.05]),
 ("Metformin 500 mg", "tablet", 60, 30, 0.35, 2.0, FLAT),
 ("Amlodipine 5 mg", "tablet", 36, 30, 0.30, 2.2, FLAT),
 ("ORS sachet", "sachet", 20, 4, 2.5, 20.0, [.7,.75,.95,1.3,1.5,1.45,1.35,1.2,1.0,.85,.75,.7]),
 ("Zinc 20 mg (child)", "tablet", 18, 14, 0.6, 4.0, [.7,.75,.95,1.3,1.5,1.45,1.35,1.2,1.0,.85,.75,.7]),
 ("Iron-Folic Acid", "tablet", 70, 30, 0.20, 1.0, FLAT),
 ("Albendazole 400 mg", "tablet", 9, 1, 1.2, 12.0, [1,1,1.4,1,1,1,1,1.4,1,1,1,1]),
 ("Malaria ACT kit", "kit", 3.5, 1, 45.0, 180.0, [.5,.45,.45,.5,.6,.9,1.7,2.0,1.9,1.4,.8,.6]),
 ("Cetirizine 10 mg", "tablet", 26, 5, 0.20, 1.8, [1.1,1.2,1.3,1.1,.9,.85,.85,.85,.9,1.0,1.05,1.1]),
 ("Anti-Snake Venom", "vial", 0.6, 10, 550.0, 900.0, [.4,.4,.5,.6,.8,1.6,2.2,2.2,1.6,1.0,.6,.4]),
]
medicines = pd.DataFrame(med_rows, columns=["medicine", "unit", "base_daily_units", "units_per_patient",
                                            "govt_price", "retail_price", "season"])
medicines["season"] = medicines["season"].apply(json.dumps)

# ---------- 3. Two years of daily usage ----------
WEEKDAY = [1.25, 1.10, 1.00, 1.00, 0.95, 0.90, 0.30]          # Mon..Sun
dates = pd.date_range(end=TODAY - pd.Timedelta(days=1), periods=730)
use_rows = []
for _, c in phcs.iterrows():
    size = c["population"] / 30000
    for _, m in medicines.iterrows():
        season = json.loads(m["season"])
        local = rng.uniform(0.75, 1.25)                     # each centre is a bit different
        trend = rng.uniform(0.98, 1.08)                     # slow growth over two years
        lam = (m["base_daily_units"] * size * local
               * np.array([season[d.month - 1] * WEEKDAY[d.dayofweek] for d in dates])
               * np.linspace(1, trend, len(dates)))
        units = rng.poisson(lam)
        use_rows.append(pd.DataFrame({"date": dates.date, "phc_id": c["phc_id"],
                                      "medicine": m["medicine"], "units": units}))
usage = pd.concat(use_rows, ignore_index=True)

# ---------- 4. Today's stock, by batch (deliberately uneven, with some near-expiry) ----------
last28 = usage[usage["date"] >= (TODAY - pd.Timedelta(days=28)).date()]
avg = last28.groupby(["phc_id", "medicine"])["units"].mean()
batch_rows = []
for (pid, med), rate in avg.items():
    days_cover = rng.choice([3, 5, 8, 12, 16, 22, 30, 40, 55, 80],
                            p=[.04, .05, .08, .12, .15, .16, .15, .12, .08, .05])
    total = max(0, int(round(rate * days_cover)))
    n_batches = rng.choice([1, 2, 3], p=[.4, .4, .2])
    split = rng.dirichlet(np.ones(n_batches)) * total
    for k, q in enumerate(split):
        # most batches have long shelf life; ~15% expire within 30-75 days
        days_to_expiry = int(rng.choice([rng.integers(30, 75), rng.integers(120, 700)], p=[.15, .85]))
        batch_rows.append({"phc_id": pid, "medicine": med, "batch": f"B{rng.integers(10000, 99999)}",
                           "qty": int(round(q)), "expiry": (TODAY + pd.Timedelta(days=days_to_expiry)).date()})
batches = pd.DataFrame(batch_rows)
batches = batches[batches["qty"] > 0]

import os; os.makedirs("data", exist_ok=True)
phcs.to_csv("data/phcs.csv", index=False)
medicines.to_csv("data/medicines.csv", index=False)
usage.to_csv("data/usage_daily.csv", index=False)
batches.to_csv("data/batches.csv", index=False)
print(f"{len(phcs)} PHCs, {len(medicines)} medicines, {len(usage):,} usage rows, {len(batches)} batches")
