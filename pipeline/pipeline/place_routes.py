"""Road routes for find your town (FR-045, T107).

Each place in places.json gets the road route to its nearest clinic, from the same Valhalla
server and the same place and clinic points as its drive time. One small file per place, named
by its position in places.json, so the page fetches only the route it draws. The file carries
the place's name and county, so the page can refuse a route that does not match the place.

The finder's minutes are this route's own drive time, calibrated (T108), so the number on the
sign and the road on the map always agree. The matrix still picks the nearest clinic; a check of
313 trips found batch-matrix and single-route times within half a minute for 306 of them, but the
few that differed could disagree with the drawn road by up to 13 minutes. places.json and
place_trips.csv are updated together.
"""

import csv
import json

from . import calibrate, config, routing, story

ROUTES = config.SITE_DATA / "routes"
# Build check limits (build.py check 12): how far a route's ends may sit from the place and
# clinic points (Valhalla snaps each to the nearest road), and how far the route's own drive
# time, calibrated, may differ from the finder's minutes, which come from the matrix.
MAX_SNAP_KM = 10.0  # island towns (La Pointe, Washington) start up to 8 km from their point
AGREE_MIN = 3
AGREE_SHARE = 0.10
# About 80 m. The finder frames a place and its clinic, so one pixel is a few hundred meters.
TOLERANCE = 0.0008


def place_route(place: dict, clinic: dict) -> dict:
    raw, shape, at = routing.route_timed(place, clinic)
    keep = story.simplify_mask(shape, TOLERANCE)
    total = at[-1] or 1.0
    coords = [[round(p[0], 4), round(p[1], 4)] for p, k in zip(shape, keep) if k]
    t = [round(a / total, 3) for a, k in zip(at, keep) if k]
    t[0], t[-1] = 0.0, 1.0
    return {"name": place["name"], "county": place["county"], "raw_minutes": round(raw, 1),
            "c": coords, "t": t}


def build(limit: int | None = None) -> int:
    data = json.loads((config.SITE_DATA / "places.json").read_text())
    factor = calibrate.factor()
    ROUTES.mkdir(parents=True, exist_ok=True)
    for old in ROUTES.glob("*.json"):
        old.unlink()
    places = data["places"][:limit] if limit else data["places"]
    route_minutes = {}
    for i, p in enumerate(places):
        clinic = data["clinics"][p["clinic"]]
        route = place_route(p, clinic)
        (ROUTES / f"{i}.json").write_text(json.dumps(route, separators=(",", ":")) + "\n")
        # Same rounding as story.places_data: calibrated to a tenth, then whole minutes.
        calibrated = round(route["raw_minutes"] * factor, 1)
        p["minutes"] = round(calibrated)
        p["band"] = config.band_for(p["minutes"])
        # place_trips.csv keeps its own rule, the band of the minutes to a tenth, as before.
        route_minutes[(p["name"], p["county"], p["kind"])] = (route["raw_minutes"], calibrated, config.band_for(calibrated))
        if i % 100 == 0:
            print(f"place routes: {i + 1} of {len(places)}", flush=True)
    if limit is None:
        (config.SITE_DATA / "places.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
        sync_place_trips(route_minutes)
    return len(places)


def sync_place_trips(route_minutes: dict) -> None:
    """Carry the route times into place_trips.csv, keyed by name, county, and kind."""
    keys = {r["geoid"]: (r["name"], r["county_name"], r["kind"])
            for r in csv.DictReader(open(config.INTERIM / "places.csv", newline=""))}
    path = config.INTERIM / "place_trips.csv"
    with open(path, newline="") as f:
        reader = csv.DictReader(f)
        fields, rows = reader.fieldnames, list(reader)
    for r in rows:
        hit = route_minutes.get(keys.get(r["geoid"]))
        if hit:
            r["raw_minutes"], r["minutes"], r["band"] = hit[0], hit[1], hit[2]
    with open(path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(rows)
