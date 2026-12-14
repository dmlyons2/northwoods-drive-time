"""Build data-model.md Place rows: Wisconsin cities, villages, and towns for the finder.

Input:
  Census 2020 county subdivision gazetteer (research R13). Wisconsin's county subdivisions are
  its cities, villages, and towns, which together cover the state.
Output:
  data/interim/places.csv
"""

import csv
import io
import zipfile

from . import config, net, origins

GAZETTEER_URL = (
    "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2020_Gazetteer/"
    "2020_Gaz_cousubs_national.zip"
)
FIELDS = ["geoid", "name", "kind", "county_fips", "county_name", "lat", "lon"]
KINDS = ("city", "village", "town")


def parse_name(full: str) -> tuple[str, str] | None:
    """Split a gazetteer name such as "Lincoln town" into ("Lincoln", "town").

    Returns None for a name with no city, village, or town suffix, which the finder skips.
    """
    for kind in KINDS:
        if full.endswith(" " + kind):
            return full[: -len(kind) - 1], kind
    return None


def rows_from_gazetteer(text: str, counties: dict[str, str]) -> list[dict]:
    """Wisconsin rows with land area, one per county part."""
    places = []
    for r in csv.DictReader(io.StringIO(text), delimiter="\t"):
        r = {k.strip(): v.strip() for k, v in r.items()}
        if r["USPS"] != "WI" or int(r["ALAND"]) <= 0:
            continue
        parsed = parse_name(r["NAME"])
        if parsed is None:
            continue
        name, kind = parsed
        county_fips = r["GEOID"][2:5]
        places.append({
            "geoid": r["GEOID"],
            "name": name,
            "kind": kind,
            "county_fips": county_fips,
            "county_name": counties[county_fips],
            "lat": float(r["INTPTLAT"]),
            "lon": float(r["INTPTLONG"]),
        })
    return sorted(places, key=lambda p: p["geoid"])


def build() -> list[dict]:
    body = net.cached_get(GAZETTEER_URL, config.RAW / "census_gazetteer_cousubs")
    with zipfile.ZipFile(io.BytesIO(body)) as z:
        text = z.read(z.namelist()[0]).decode("utf-8")
    places = rows_from_gazetteer(text, origins.county_names())
    with open(config.INTERIM / "places.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(places)
    return places
