"""Build data-model.md Clinic rows from the WAI list and the border clinic search.

Inputs:
  data/interim/wai_clinics_geocoded.csv  parsed and geocoded WAI network list
  data/interim/border_clinics.csv        hand search of nearby MI and MN clinics (T007)
Output:
  data/interim/clinics.csv
"""

import csv
import json
import urllib.parse

from . import config, net

WAI_LIST_URL = "https://wai.wisc.edu/memory-clinic-network-list/"
WAI_CLINIC_URL = "https://wai.wisc.edu/clinic-network-1/{slug}/"
WAI_RETRIEVED = "2026-12-08"

FIELDS = [
    "clinic_id", "name", "street", "city", "state", "zip", "lat", "lon",
    "geocode_source", "network", "access", "included", "source_url", "retrieved",
]


def is_restricted(name: str) -> bool:
    """Clinics that serve only veterans (FR-006)."""
    lowered = name.lower()
    return " va " in f" {lowered} " or "veterans" in lowered


def wai_rows() -> list[dict]:
    rows = []
    with open(config.INTERIM / "wai_clinics_geocoded.csv", newline="") as f:
        for r in csv.DictReader(f):
            access = "restricted" if is_restricted(r["name"]) else "public"
            rows.append({
                "clinic_id": r["slug"],
                "name": r["name"],
                "street": r["street"],
                "city": r["city"],
                "state": "WI",
                "zip": r["zip"],
                "lat": r["lat"],
                "lon": r["lon"],
                "geocode_source": r["geocode_source"],
                "network": "wai",
                "access": access,
                "included": str(access == "public").lower(),
                "source_url": WAI_CLINIC_URL.format(slug=r["slug"]),
                "retrieved": WAI_RETRIEVED,
            })
    return rows


def geocode(street: str, city: str, state: str, zip_code: str) -> tuple[str, str, str]:
    """Geocode one address with the Census one-line geocoder, cached in data/raw/geocode/."""
    address = ", ".join(p for p in (street, city, f"{state} {zip_code}".strip()) if p)
    query = urllib.parse.urlencode({
        "address": address, "benchmark": "Public_AR_Current", "format": "json",
    })
    url = f"https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?{query}"
    data = json.loads(net.cached_get(url, config.RAW / "geocode" / "oneline"))
    matches = data.get("result", {}).get("addressMatches", [])
    if matches:
        coords = matches[0]["coordinates"]
        return f"{coords['y']:.6f}", f"{coords['x']:.6f}", "census_oneline"
    # Fallback: OpenStreetMap Nominatim, structured query, cached like every other request.
    query = urllib.parse.urlencode({
        "street": street, "city": city, "state": state, "postalcode": zip_code,
        "country": "US", "format": "json", "limit": 1,
    })
    url = f"https://nominatim.openstreetmap.org/search?{query}"
    hits = json.loads(net.cached_get(url, config.RAW / "geocode" / "nominatim"))
    if not hits:
        return "", "", "no_match"
    return f"{float(hits[0]['lat']):.6f}", f"{float(hits[0]['lon']):.6f}", "nominatim"


def slugify(text: str) -> str:
    keep = [c.lower() if c.isalnum() else "-" for c in text]
    return "-".join(part for part in "".join(keep).split("-") if part)


def border_rows() -> list[dict]:
    path = config.INTERIM / "border_clinics.csv"
    if not path.exists():
        raise FileNotFoundError(
            f"{path} is missing. The border clinic search (T007) must be recorded before building."
        )
    rows = []
    with open(path, newline="") as f:
        for r in csv.DictReader(f):
            lat, lon, source = r.get("lat", ""), r.get("lon", ""), "border_csv"
            if not (lat and lon):
                lat, lon, source = geocode(r["street"], r["city"], r["state"], r["zip"])
            access = r["access"].strip()
            if access not in ("public", "restricted"):
                raise ValueError(f"Border clinic {r['name']!r} has access {access!r}")
            rows.append({
                "clinic_id": f"border-{slugify(r['name'] + ' ' + r['city'])}",
                "name": r["name"],
                "street": r["street"],
                "city": r["city"],
                "state": r["state"],
                "zip": r["zip"],
                "lat": lat,
                "lon": lon,
                "geocode_source": source,
                "network": "border",
                "access": access,
                # Border clinics never count as included clinics. They only test the headline (FR-007).
                "included": "false",
                "source_url": r["source_url"],
                "retrieved": r["retrieved"],
            })
    return rows


def validate(rows: list[dict]) -> None:
    ids = [r["clinic_id"] for r in rows]
    dupes = {i for i in ids if ids.count(i) > 1}
    if dupes:
        raise ValueError(f"Duplicate clinic_id values: {sorted(dupes)}")
    for r in rows:
        if r["state"] not in ("WI", "MI", "MN"):
            raise ValueError(f"{r['clinic_id']}: state {r['state']!r} not allowed")
        if r["network"] == "border" and not r["source_url"]:
            raise ValueError(f"{r['clinic_id']}: border clinic needs a source_url")
        if r["access"] == "restricted" and r["included"] == "true":
            raise ValueError(f"{r['clinic_id']}: restricted clinic marked included")
        if r["included"] == "true" and not (r["lat"] and r["lon"]):
            raise ValueError(f"{r['clinic_id']}: included clinic has no location")


def build() -> list[dict]:
    rows = wai_rows() + border_rows()
    validate(rows)
    out = config.INTERIM / "clinics.csv"
    with open(out, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(rows)
    return rows


def included(rows: list[dict]) -> list[dict]:
    return [r for r in rows if r["included"] == "true"]


def candidate_sites(rows: list[dict]) -> list[dict]:
    """Clinics that are routed: included WAI clinics plus public border clinics.

    Clinics sharing one building are routed once; the first row stands for the site.
    """
    seen, sites = set(), []
    for r in rows:
        routed = r["included"] == "true" or (r["network"] == "border" and r["access"] == "public")
        if not routed or not (r["lat"] and r["lon"]):
            continue
        key = (round(float(r["lat"]), 5), round(float(r["lon"]), 5))
        if key in seen:
            continue
        seen.add(key)
        sites.append(r)
    return sites
