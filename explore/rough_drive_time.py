"""Rough check: drive time from each Wisconsin census tract to the nearest WAI clinic.

Exploratory only. Not the production pipeline.

Origins: 2020 Census tract centers of population (total population).
Destinations: WAI network clinics, geocoded.
Routing: OSRM public demo server (car profile, free-flow speeds), cached to disk.
Weighting: each county's Alzheimer's 65+ case estimate (Dhana et al. 2023, via the
Alzheimer's Association) spread across its tracts by total population share.

Usage: python3 -I explore/rough_drive_time.py <project_root>
"""

import csv
import json
import os
import sys
import time
import urllib.request
from collections import defaultdict

ROOT = sys.argv[1]
P = lambda *a: os.path.join(ROOT, *a)
OSRM = "https://router.project-osrm.org/table/v1/driving/"
CHUNK = 80


def county_fips_map(names):
    """WI county FIPS codes are odd numbers in alphabetical order, except Menominee (078)."""
    key = lambda n: n.replace("St. ", "Saint ")
    ordered = sorted((n for n in names if n != "Menominee"), key=key)
    fips, code = {}, 1
    for n in ordered:
        fips[n] = f"{code:03d}"
        code += 2
    fips["Menominee"] = "078"
    return fips


def load():
    tracts = []
    with open(P("data/raw/census_cenpop/CenPop2020_Mean_TR55.txt"), encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            tracts.append({"geoid": r["STATEFP"] + r["COUNTYFP"] + r["TRACTCE"],
                           "county": r["COUNTYFP"], "pop": int(r["POPULATION"]),
                           "lat": float(r["LATITUDE"]), "lon": float(r["LONGITUDE"])})
    clinics = {}
    with open(P("data/interim/wai_clinics_geocoded.csv")) as f:
        for r in csv.DictReader(f):
            k = (round(float(r["lat"]), 5), round(float(r["lon"]), 5))
            clinics.setdefault(k, []).append(r["slug"])
    county = {}
    with open(P("data/interim/alz_wi_county_2020.csv")) as f:
        rows = list(csv.DictReader(f))
    fips = county_fips_map([r["county"] for r in rows])
    for r in rows:
        county[fips[r["county"]]] = {"name": r["county"], "cases": int(r["ad_cases65_rounded"]),
                                     "pop65": int(r["pop65_rounded"])}
    return tracts, clinics, county


def osrm_table(origins, dests, cache_path):
    if os.path.exists(cache_path):
        return json.load(open(cache_path))
    coords = ";".join(f"{lon:.6f},{lat:.6f}" for lat, lon in origins + dests)
    src = ";".join(str(i) for i in range(len(origins)))
    dst = ";".join(str(i) for i in range(len(origins), len(origins) + len(dests)))
    url = f"{OSRM}{coords}?sources={src}&destinations={dst}&annotations=duration"
    req = urllib.request.Request(url, headers={"User-Agent": "dataviz-rough-check/0.1"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.load(resp)
    if data.get("code") != "Ok":
        raise RuntimeError(data)
    json.dump(data, open(cache_path, "w"))
    time.sleep(1.1)
    return data


def main():
    tracts, clinics, county = load()
    dest_keys = list(clinics)
    os.makedirs(P("data/raw/osrm"), exist_ok=True)
    for i in range(0, len(tracts), CHUNK):
        chunk = tracts[i:i + CHUNK]
        data = osrm_table([(t["lat"], t["lon"]) for t in chunk], dest_keys,
                          P("data/raw/osrm", f"table_{i:05d}.json"))
        for t, row in zip(chunk, data["durations"]):
            vals = [(d, k) for d, k in zip(row, dest_keys) if d is not None]
            d, k = min(vals) if vals else (None, None)
            t["minutes"] = d / 60 if d is not None else None
            t["nearest"] = clinics[k][0] if k else ""

    county_pop = defaultdict(int)
    for t in tracts:
        county_pop[t["county"]] += t["pop"]
    for t in tracts:
        c = county[t["county"]]
        share = t["pop"] / county_pop[t["county"]] if county_pop[t["county"]] else 0
        t["ad_cases"] = c["cases"] * share
        t["pop65"] = c["pop65"] * share

    with open(P("data/interim/tract_drive_time_rough.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["geoid", "county", "pop", "lat", "lon", "minutes",
                                          "nearest", "ad_cases", "pop65"])
        w.writeheader()
        w.writerows(tracts)

    bands = [(0, 30), (30, 60), (60, 90), (90, 1e9)]
    tot = {k: sum(t[k] for t in tracts if t["minutes"] is not None) for k in ("pop", "pop65", "ad_cases")}
    missing = [t["geoid"] for t in tracts if t["minutes"] is None]
    print(f"tracts: {len(tracts)}  unique clinic sites: {len(dest_keys)}  unrouted tracts: {len(missing)}")
    print("\nband (min)    total pop   65+ (est)   AD cases 65+ (est)")
    for lo, hi in bands:
        sel = [t for t in tracts if t["minutes"] is not None and lo <= t["minutes"] < hi]
        lab = f"{lo}-{int(hi)}" if hi < 1e9 else f"{lo}+"
        print(f"{lab:<12}" + "".join(
            f"{100 * sum(t[k] for t in sel) / tot[k]:>10.1f}%" for k in ("pop", "pop65", "ad_cases"))
            + f"   (~{sum(t['ad_cases'] for t in sel):,.0f} cases)")

    by_c = defaultdict(lambda: [0.0, 0.0])
    for t in tracts:
        if t["minutes"] is not None:
            by_c[t["county"]][0] += t["minutes"] * t["ad_cases"]
            by_c[t["county"]][1] += t["ad_cases"]
    ranked = sorted(((v[0] / v[1], county[k]["name"]) for k, v in by_c.items() if v[1]), reverse=True)
    print("\nCounties by case-weighted mean drive time (top 12):")
    for m, n in ranked[:12]:
        print(f"  {n:<14}{m:6.0f} min")
    print("Shortest 5:", ", ".join(f"{n} {m:.0f}" for m, n in ranked[-5:]))


if __name__ == "__main__":
    main()
