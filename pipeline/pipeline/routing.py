"""Drive times from Valhalla (research R1) and nearest-clinic trips (data-model.md Trip).

Every request is cached under data/raw/valhalla/ by pipeline.net, with its retrieval date.
"""

import csv
import json
import math

from . import config, net

CACHE = config.RAW / "valhalla"
# Straight-line nearest sites per origin sent to the matrix. Drive-time nearest is checked
# against these; the runner-up gap is reported so close calls can be reviewed.
CANDIDATES_PER_ORIGIN = 6
CANDIDATE_RATIO = 1.5
CANDIDATE_SLACK_KM = 15.0

TRIP_FIELDS = [
    "geoid", "clinic_id", "raw_minutes", "minutes", "band",
    "runner_up_clinic_id", "runner_up_minutes", "border_closer", "unroutable",
]


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


# A trip's start may not snap to the lowest road class (driveways, service and some forest
# roads), which Valhalla can price at walking pace: Ackley to Marshfield read 140 minutes against
# Google's 78 because its point snapped to 7.5 km of such road (FR-046, T108). The clinic end is
# left as it was. Valhalla location search_filter, road classes from highest to lowest: motorway,
# trunk, primary, secondary, tertiary, unclassified, residential, service_other.
ORIGIN_FILTER = {"min_road_class": "residential"}


def _loc(row: dict, origin: bool = False) -> dict:
    loc = {"lat": float(row["lat"]), "lon": float(row["lon"])}
    if origin:
        loc["search_filter"] = dict(ORIGIN_FILTER)
    return loc


def matrix(sources: list[dict], targets: list[dict]) -> list[list[float | None]]:
    """Minutes from each source to each target. None when Valhalla finds no route."""
    payload = {
        "sources": [_loc(s, origin=True) for s in sources],
        "targets": [_loc(t) for t in targets],
        "costing": "auto",
        "units": "kilometers",
    }
    data = json.loads(net.cached_post_json(f"{config.VALHALLA_URL}/sources_to_targets", payload, CACHE))
    out = [[None] * len(targets) for _ in sources]
    if "sources_to_targets" in data:
        for row in data["sources_to_targets"]:
            for cell in row:
                if cell.get("time") is not None:
                    out[cell["from_index"]][cell["to_index"]] = cell["time"] / 60.0
    else:
        for i, row in enumerate(data["durations"]):
            for j, secs in enumerate(row):
                out[i][j] = None if secs is None else secs / 60.0
    return out


def decode_polyline6(encoded: str) -> list[list[float]]:
    """Decode a Valhalla polyline6 string to [lon, lat] pairs."""
    coords, index, lat, lon = [], 0, 0, 0
    while index < len(encoded):
        for axis in (0, 1):
            shift, result = 0, 0
            while True:
                b = ord(encoded[index]) - 63
                index += 1
                result |= (b & 0x1F) << shift
                shift += 5
                if b < 0x20:
                    break
            delta = ~(result >> 1) if result & 1 else result >> 1
            if axis == 0:
                lat += delta
            else:
                lon += delta
        coords.append([lon / 1e6, lat / 1e6])
    return coords


def route(origin: dict, clinic: dict) -> tuple[float, list[list[float]]]:
    """Minutes and the route shape as [lon, lat] pairs, for a named story trip."""
    payload = {
        "locations": [_loc(origin, origin=True), _loc(clinic)],
        "costing": "auto",
        "units": "kilometers",
        "directions_type": "none",
    }
    data = json.loads(net.cached_post_json(f"{config.VALHALLA_URL}/route", payload, CACHE))
    leg = data["trip"]["legs"][0]
    return data["trip"]["summary"]["time"] / 60.0, decode_polyline6(leg["shape"])


def route_timed(origin: dict, clinic: dict) -> tuple[float, list[list[float]], list[float]]:
    """Like route(), plus the raw minutes from the start to each shape point (FR-032, T089).

    Valhalla gives a time per maneuver. Within a maneuver, time is spread over its shape points
    in proportion to distance, so the marker on the page slows where the road is slow.
    """
    payload = {
        "locations": [_loc(origin, origin=True), _loc(clinic)],
        "costing": "auto",
        "units": "kilometers",
        "directions_type": "maneuvers",
    }
    data = json.loads(net.cached_post_json(f"{config.VALHALLA_URL}/route", payload, CACHE))
    leg = data["trip"]["legs"][0]
    shape = decode_polyline6(leg["shape"])
    at = [0.0] * len(shape)
    for m in leg["maneuvers"]:
        b, e = m["begin_shape_index"], m["end_shape_index"]
        if e <= b:
            continue
        seg = [haversine_km(shape[i][1], shape[i][0], shape[i + 1][1], shape[i + 1][0]) for i in range(b, e)]
        total = sum(seg) or 1.0
        run = at[b]
        for k, d in enumerate(seg):
            run += m["time"] * d / total / 60.0
            at[b + k + 1] = run
    return data["trip"]["summary"]["time"] / 60.0, shape, at


# The public server rejects matrix requests where any source and target are more than
# 150 km apart in a straight line. Pairs past this margin go to the route endpoint instead.
MATRIX_MAX_KM = 145.0
# The public server also caps a matrix at 100 source-target cells.
MATRIX_MAX_CELLS = 100


def raw_nearest(origins: list[dict], sites: list[dict]) -> dict[str, list[tuple[float, dict]]]:
    """For each origin GEOID, candidate sites sorted by raw Valhalla minutes.

    Candidates are each origin's nearest sites in a straight line. Short pairs are batched into
    matrix requests by county, and long pairs are sent one at a time to the route endpoint.
    """
    def km(o, s):
        return haversine_km(float(o["lat"]), float(o["lon"]), float(s["lat"]), float(s["lon"]))

    included_sites = [s for s in sites if s["included"] == "true"]
    border_sites = [s for s in sites if s["included"] != "true"]
    wanted = {}
    for o in origins:
        # Candidates come from included clinics first, so a nearby border clinic can never
        # crowd out the Wisconsin clinics. A site much farther in a straight line than the
        # closest included one cannot be nearest by road.
        near = sorted(included_sites, key=lambda s: km(o, s))[:CANDIDATES_PER_ORIGIN]
        limit = km(o, near[0]) * CANDIDATE_RATIO + CANDIDATE_SLACK_KM
        chosen = [s for s in near if km(o, s) <= limit]
        chosen += [s for s in border_sites if km(o, s) <= limit]
        wanted[o["geoid"]] = {s["clinic_id"]: s for s in chosen}
    found: dict[str, dict[str, float]] = {o["geoid"]: {} for o in origins}

    by_county: dict[str, list[dict]] = {}
    for o in sorted(origins, key=lambda o: o["geoid"]):
        by_county.setdefault(o["county_fips"], []).append(o)
    def eligible(batch):
        union = {cid: s for o in batch for cid, s in wanted[o["geoid"]].items()}
        return sorted(
            (s for s in union.values() if all(km(o, s) <= MATRIX_MAX_KM for o in batch)),
            key=lambda s: s["clinic_id"],
        )

    for group in by_county.values():
        batch: list[dict] = []
        batches = []
        for o in group:
            trial = batch + [o]
            if batch and len(trial) * len(eligible(trial)) > MATRIX_MAX_CELLS:
                batches.append(batch)
                trial = [o]
            batch = trial
        if batch:
            batches.append(batch)
        for batch in batches:
            targets = eligible(batch)
            if not targets:
                continue
            try:
                rows = matrix(batch, targets)
            except RuntimeError as err:
                if '"error_code":170' not in str(err) or len(batch) == 1:
                    if '"error_code":170' in str(err):
                        print(f"unconnected: {batch[0]['geoid']}")
                        continue
                    raise
                # One origin cannot reach the road network (an island); retry singly.
                rows = []
                for o in batch:
                    try:
                        rows.append(matrix([o], targets)[0])
                    except RuntimeError as single:
                        if '"error_code":170' not in str(single):
                            raise
                        print(f"unconnected: {o['geoid']}")
                        rows.append([None] * len(targets))
            for o, row in zip(batch, rows):
                for m, s in zip(row, targets):
                    if m is not None and s["clinic_id"] in wanted[o["geoid"]]:
                        found[o["geoid"]][s["clinic_id"]] = m

    for o in origins:
        for cid, s in wanted[o["geoid"]].items():
            if cid in found[o["geoid"]]:
                continue
            # The matrix leaves long road paths blank, so those go to the route endpoint.
            try:
                found[o["geoid"]][cid] = route(o, s)[0]
            except (RuntimeError, KeyError) as err:
                print(f"no route {o['geoid']} -> {cid}: {str(err)[:120]}")

    return {
        g: sorted(((m, wanted[g][cid]) for cid, m in res.items()), key=lambda p: p[0])
        for g, res in found.items()
    }


def nearest_trips(raw: dict[str, list[tuple[float, dict]]], factor: float) -> list[dict]:
    """Apply calibration and pick the nearest included clinic (data-model.md Trip)."""
    trips = []
    for geoid, pairs in raw.items():
        included = [(m, s) for m, s in pairs if s["included"] == "true"]
        border = [(m, s) for m, s in pairs if s["network"] == "border"]
        if not included:
            trips.append({**dict.fromkeys(TRIP_FIELDS, ""), "geoid": geoid,
                          "border_closer": "false", "unroutable": "true"})
            continue
        best_m, best = included[0]
        runner = included[1] if len(included) > 1 else (None, {"clinic_id": ""})
        minutes = round(best_m * factor, 1)
        trips.append({
            "geoid": geoid,
            "clinic_id": best["clinic_id"],
            "raw_minutes": round(best_m, 1),
            "minutes": minutes,
            "band": config.band_for(minutes),
            "runner_up_clinic_id": runner[1]["clinic_id"],
            "runner_up_minutes": "" if runner[0] is None else round(runner[0] * factor, 1),
            "border_closer": str(bool(border) and border[0][0] < best_m).lower(),
            "unroutable": "false",
        })
    return sorted(trips, key=lambda t: t["geoid"])


def write_trips(trips: list[dict], name: str = "trips.csv") -> None:
    with open(config.INTERIM / name, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=TRIP_FIELDS)
        w.writeheader()
        w.writerows(trips)
