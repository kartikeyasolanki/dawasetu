"""
DawaSetu - Step 2: learn demand patterns and export data for the app.

1. Seasonality: for each medicine, how much higher or lower each month is than average
   (learned from 2 years of district usage).
2. Base rate: each centre's recent usage (last 28 days) with the season taken out,
   so it can be projected into any month.
3. Backtest: forecast the last 28 days using only data before them, and measure the error (MAPE).
4. Export everything to ../app/data/ds-data.js for the web app.
Run: python engine.py
"""
import json
import numpy as np
import pandas as pd

TODAY = pd.Timestamp("2026-12-05")
phcs = pd.read_csv("data/phcs.csv")
meds = pd.read_csv("data/medicines.csv")
usage = pd.read_csv("data/usage_daily.csv", parse_dates=["date"])
batches = pd.read_csv("data/batches.csv", parse_dates=["expiry"])
med_names = list(meds["medicine"])
usage["month"] = usage["date"].dt.month - 1

# ---------- 1. Seasonality learned from data ----------
def learn_season(df):
    daily = df.groupby(["medicine", "date", "month"])["units"].sum().reset_index()
    by_month = daily.groupby(["medicine", "month"])["units"].mean().unstack()
    return by_month.div(by_month.mean(axis=1), axis=0)          # 1.0 = an average month

season = learn_season(usage).loc[med_names]

# ---------- 2. Base (de-seasonalised) daily rate per centre x medicine ----------
def base_rates(df, end, season):
    recent = df[(df["date"] < end) & (df["date"] >= end - pd.Timedelta(days=28))].copy()
    recent["idx"] = [season.loc[m, mo] for m, mo in zip(recent["medicine"], recent["month"])]
    recent["deseason"] = recent["units"] / recent["idx"]
    return recent.groupby(["phc_id", "medicine"])["deseason"].mean()

base = base_rates(usage, TODAY, season)

# ---------- 3. Backtest: predict the last 28 days from the 28 days before them ----------
cut = TODAY - pd.Timedelta(days=28)
season_bt = learn_season(usage[usage["date"] < cut]).loc[med_names]
base_bt = base_rates(usage, cut, season_bt)
test = usage[usage["date"] >= cut].groupby(["phc_id", "medicine", "month"])["units"].agg(["sum", "count"]).reset_index()
test["pred"] = [base_bt[(p, m)] * season_bt.loc[m, mo] * n for p, m, mo, n in
                zip(test["phc_id"], test["medicine"], test["month"], test["count"])]
test = test.groupby(["phc_id", "medicine"])[["sum", "pred"]].sum()
mape = float((abs(test["pred"] - test["sum"]) / test["sum"].clip(lower=1)).median() * 100)
naive_mape = None
print(f"Backtest: median absolute % error over 28 days = {mape:.1f}%")

# ---------- 4. Export for the app ----------
monthly = (usage.assign(ym=usage["date"].dt.to_period("M").astype(str))
           .groupby(["phc_id", "medicine", "ym"])["units"].sum().unstack().fillna(0))
months = list(monthly.columns)[-24:]
ids = list(phcs["phc_id"])
out = {
    "today": str(TODAY.date()),
    "synthetic": True,
    "backtestMAPE": round(mape, 1),
    "phcs": [{"id": r.phc_id, "name": r.phc, "taluka": r.taluka, "lat": r.lat, "lon": r.lon,
              "pop": int(r.population), "cutoff": bool(r.monsoon_cutoff), "precise": r.location_precision != "approximate"}
             for r in phcs.itertuples()],
    "meds": [{"name": r.medicine, "unit": r.unit, "upp": int(r.units_per_patient), "govt": float(r.govt_price),
              "retail": float(r.retail_price), "season": [round(float(x), 3) for x in season.loc[r.medicine]]}
             for r in meds.itertuples()],
    "base": {p: [round(float(base.get((p, m), 0)), 3) for m in med_names] for p in ids},
    "stock": {p: [[{"batch": b.batch, "qty": int(b.qty), "exp": int((b.expiry - TODAY).days)}
                   for b in batches[(batches.phc_id == p) & (batches.medicine == m)].itertuples()]
                  for m in med_names] for p in ids},
    "months": months,
    "monthly": {p: [[int(monthly.loc[(p, m), ym]) for ym in months] for m in med_names] for p in ids},
}
s = "window.DS_DATA=" + json.dumps(out, separators=(",", ":")) + ";"
open("../app/data/ds-data.js", "w").write(s)
print(f"Wrote app/data/ds-data.js ({len(s)/1024:.0f} KB)")
