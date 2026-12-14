"""Build data-model.md Origin rows: 2020 census tract population centers with 65+ counts.

Inputs:
  data/raw/census_cenpop/CenPop2020_Mean_TR55.txt   Census 2020 tract centers of population
  Census 2020 county gazetteer                       county names
  Census 2020 DHC table P12                          people 65 and older by tract
Output:
  data/interim/origins.csv
"""

import csv
import io
import json
import os
import zipfile

from . import config, net

CENPOP = config.RAW / "census_cenpop" / "CenPop2020_Mean_TR55.txt"
CENPOP_URL = "https://www2.census.gov/geo/docs/reference/cenpop2020/tract/CenPop2020_Mean_TR55.txt"
GAZETTEER_URL = (
    "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2020_Gazetteer/"
    "2020_Gaz_counties_national.zip"
)
DHC_URL = "https://api.census.gov/data/2020/dec/dhc"
# P12 sex-by-age groups for 65 and older: male 020 to 025, female 044 to 049.
P12_65PLUS = [f"P12_{n:03d}N" for n in [*range(20, 26), *range(44, 50)]]

FIELDS = ["geoid", "county_fips", "county_name", "lat", "lon", "pop_total", "pop_65plus"]


def county_names() -> dict[str, str]:
    body = net.cached_get(GAZETTEER_URL, config.RAW / "census_gazetteer")
    with zipfile.ZipFile(io.BytesIO(body)) as z:
        text = z.read(z.namelist()[0]).decode("utf-8")
    names = {}
    for r in csv.DictReader(io.StringIO(text), delimiter="\t"):
        r = {k.strip(): v for k, v in r.items()}
        if r["USPS"] == "WI":
            names[r["GEOID"][2:]] = r["NAME"].removesuffix(" County")
    return names


def pop_65plus_by_tract() -> dict[str, int] | None:
    """Tract counts from the DHC API. Returns None when no CENSUS_API_KEY is set (T006)."""
    key = os.environ.get("CENSUS_API_KEY")
    if not key:
        return None
    counts = {}
    get = ",".join(P12_65PLUS)
    # The key is sent but kept out of the cache key and cached metadata.
    url = f"{DHC_URL}?get={get}&for=tract:*&in=state:{config.WI_STATE_FIPS}"
    body = net.cached_get(url, config.RAW / "census_dhc", secret_query=f"&key={key}")
    rows = json.loads(body)
    header = rows[0]
    for row in rows[1:]:
        r = dict(zip(header, row))
        geoid = r["state"] + r["county"] + r["tract"]
        counts[geoid] = sum(int(r[v]) for v in P12_65PLUS)
    return counts


def build() -> list[dict]:
    names = county_names()
    pop65 = pop_65plus_by_tract()
    rows = []
    with open(CENPOP, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            geoid = r["STATEFP"] + r["COUNTYFP"] + r["TRACTCE"]
            rows.append({
                "geoid": geoid,
                "county_fips": r["COUNTYFP"],
                "county_name": names[r["COUNTYFP"]],
                "lat": f"{float(r['LATITUDE']):.6f}",
                "lon": f"{float(r['LONGITUDE']):.6f}",
                "pop_total": int(r["POPULATION"]),
                "pop_65plus": "" if pop65 is None else pop65.get(geoid, ""),
            })
    if pop65 is not None:
        missing = [r["geoid"] for r in rows if r["pop_65plus"] == ""]
        if missing:
            raise ValueError(f"{len(missing)} tracts have no 65+ count, e.g. {missing[:3]}")
    with open(config.INTERIM / "origins.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(rows)
    return rows
