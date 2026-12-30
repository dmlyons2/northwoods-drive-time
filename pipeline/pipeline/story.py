"""Story data for the page, per contracts/story-data.md.

Writes site/public/data/story.json, route-beat1.geojson, route-beat2.geojson, sources.json, and
places.json.
Every number the page shows comes from here (FR-010).
"""

import csv
import datetime as dt
import json
import re

from . import calibrate, config, routing

HEADLINE = "In Wisconsin's Northwoods, the nearest memory clinic in the state's network is close to two hours away."
CAREGIVER_LABEL = (
    "A composite story. The trip starts at a census population center, not a real home."
)
BEAT1_COUNTY = "Forest"
BEAT1_LABEL = "near Crandon, Forest County"
BEAT2_LABEL = "downtown Madison"
# Beat two starts at the Dane County tract population center closest to the State Capitol.
CAPITOL = (43.0747, -89.3842)


def read_csv(name: str) -> list[dict]:
    with open(config.INTERIM / name, newline="") as f:
        return list(csv.DictReader(f))


def simplify(points: list[list[float]], tolerance: float = 0.0004) -> list[list[float]]:
    """Ramer-Douglas-Peucker line simplification in degrees, keeping both ends."""
    keep = simplify_mask(points, tolerance)
    return [[round(x, 5), round(y, 5)] for p, k in zip(points, keep) if k for x, y in [p]]


def simplify_mask(points: list[list[float]], tolerance: float = 0.0004) -> list[bool]:
    """Which points simplify() keeps."""
    if len(points) < 3:
        return [True] * len(points)

    def dist(p, a, b):
        (x, y), (x1, y1), (x2, y2) = p, a, b
        dx, dy = x2 - x1, y2 - y1
        if dx == dy == 0:
            return ((x - x1) ** 2 + (y - y1) ** 2) ** 0.5
        t = max(0.0, min(1.0, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)))
        return ((x - x1 - t * dx) ** 2 + (y - y1 - t * dy) ** 2) ** 0.5

    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        i, j = stack.pop()
        best, idx = 0.0, None
        for k in range(i + 1, j):
            d = dist(points[k], points[i], points[j])
            if d > best:
                best, idx = d, k
        if idx is not None and best > tolerance:
            keep[idx] = True
            stack += [(i, idx), (idx, j)]
    return keep


def weighted_median(pairs: list[tuple[float, int]]) -> float | None:
    """Median of values weighted by counts: half the people are at or below it."""
    pairs = sorted((v, w) for v, w in pairs if w > 0)
    total = sum(w for _, w in pairs)
    if not total:
        return None
    run = 0
    for v, w in pairs:
        run += w
        if run * 2 >= total:
            return v
    return pairs[-1][0]


def representative_tracts(origins: list[dict]) -> dict[str, dict]:
    """Most populous tract per county: 'the most populous parts' in the brief and method note."""
    best: dict[str, dict] = {}
    for o in origins:
        c = o["county_name"]
        if c not in best or int(o["pop_total"]) > int(best[c]["pop_total"]):
            best[c] = o
    return best


def northwoods(origins, trips_by_geoid) -> tuple[list[str], list[dict]]:
    """Apply the data-model.md Northwoods rule. Returns kept counties and every decision."""
    reps = representative_tracts(origins)
    kept, decisions = [], []
    for county in config.NORTHWOODS_CANDIDATES:
        t = trips_by_geoid[reps[county]["geoid"]]
        minutes = float(t["minutes"]) if t["minutes"] else None
        reason = None
        # The border check was retired on 2026-12-15 (Dave): the story counts only the state
        # network's memory clinics, in Wisconsin and across the line alike (FR-007, T086).
        if minutes is None or minutes < config.NORTHWOODS_MIN_MINUTES:
            reason = f"calibrated time under {config.NORTHWOODS_MIN_MINUTES} minutes"
        decisions.append({"county": county, "geoid": t["geoid"], "minutes": minutes,
                          "clinic_id": t["clinic_id"], "kept": reason is None, "reason": reason})
        if reason is None:
            kept.append(county)
    return kept, decisions


def story_trip(beat, label, origin, clinic, factor):
    raw, shape, at = routing.route_timed(origin, clinic)
    minutes = round(raw * factor)
    coords = simplify(shape)
    # Time fraction at each kept point, so the page places the marker by drive time (T089).
    end = at[-1] or 1.0
    t = [round(a / end, 4) for a, k in zip(at, simplify_mask(shape)) if k]
    feature = {
        "type": "Feature",
        "properties": {"beat": beat, "t": t},
        "geometry": {"type": "LineString", "coordinates": coords},
    }
    (config.SITE_DATA / f"route-beat{beat}.geojson").write_text(
        json.dumps({"type": "FeatureCollection", "features": [feature]}) + "\n"
    )
    return {
        "beat": beat,
        "origin_label": label,
        "geoid": origin["geoid"],
        "clinic_id": clinic["clinic_id"],
        "clinic_name": clinic["name"],
        "clinic_city": clinic["city"],
        "minutes": minutes,
        "route_file": f"route-beat{beat}.geojson",
    }


def hours_minutes(m: int) -> str:
    h, mm = divmod(int(m), 60)
    if h == 0:
        return f"{mm} minutes"
    return f"{h} hour{'s' if h > 1 else ''} {mm} minutes" if mm else f"{h} hours"


def check_source_rows(rows: list[dict]) -> None:
    """Fail on a source row that a stray comma split across columns (found 2026-12-14)."""
    for r in rows:
        if None in r or not r["url"].startswith("https://") or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", r["retrieved"]):
            raise ValueError(f"sources.csv row is malformed; quote any field with a comma: {r['name']!r}")


def sources(clinics: list[dict]) -> list[dict]:
    rows = read_csv("sources.csv")
    check_source_rows(rows)
    for c in clinics:
        if c["network"] == "border" and c["access"] == "public":
            rows.append({
                "name": f"{c['name']}, {c['city']}, {c['state']} (neurology outside the state network)",
                "publisher": c["name"],
                "vintage": "Web page",
                "url": c["source_url"],
                "retrieved": c["retrieved"],
                "terms": "Public web page; name and address cited as facts",
                "page_obligation": "Cite the page",
            })
    return rows


def places_data(clinics: list[dict]) -> dict:
    """The find-your-town lookup, per contract places.json (research R13)."""
    places = {p["geoid"]: p for p in read_csv("places.csv")}
    trips = read_csv("place_trips.csv")
    included = sorted((c for c in clinics if c["included"] == "true"), key=lambda c: c["clinic_id"])
    index = {c["clinic_id"]: i for i, c in enumerate(included)}

    rows = []
    for t in trips:
        if t["unroutable"] == "true":
            continue
        p = places[t["geoid"]]
        minutes = round(float(t["minutes"]))
        rows.append({
            "name": p["name"], "kind": p["kind"], "county": p["county_name"],
            "lat": round(float(p["lat"]), 4), "lon": round(float(p["lon"]), 4),
            # The band follows the whole minutes the page shows, so "30 min" never reads
            # as "under 30 minutes".
            "minutes": minutes, "band": config.band_for(minutes), "clinic": index[t["clinic_id"]],
        })

    rows.sort(key=lambda r: (r["name"], r["county"], r["kind"]))
    return {
        "clinics": [{"name": c["name"], "city": c["city"], "lat": round(float(c["lat"]), 4),
                     "lon": round(float(c["lon"]), 4)} for c in included],
        "places": rows,
        "unroutable": sum(1 for t in trips if t["unroutable"] == "true"),
    }


def build() -> dict:
    origins = read_csv("origins.csv")
    clinics = read_csv("clinics.csv")
    trips = read_csv("trips.csv")
    factor = calibrate.factor()
    by_geoid = {t["geoid"]: t for t in trips}
    by_clinic = {c["clinic_id"]: c for c in clinics}
    origin_by = {o["geoid"]: o for o in origins}

    kept, decisions = northwoods(origins, by_geoid)

    o1 = representative_tracts(origins)[BEAT1_COUNTY]
    c1 = by_clinic[by_geoid[o1["geoid"]]["clinic_id"]]
    dane = [o for o in origins if o["county_name"] == "Dane"]
    o2 = min(dane, key=lambda o: routing.haversine_km(float(o["lat"]), float(o["lon"]), *CAPITOL))
    c2 = by_clinic[by_geoid[o2["geoid"]]["clinic_id"]]
    beat1 = story_trip(1, BEAT1_LABEL, o1, c1, factor)
    beat1["caregiver_label"] = CAREGIVER_LABEL
    # There and back on the same roads (T082): the page says "about", since the return can differ.
    beat1["round_trip_minutes"] = 2 * beat1["minutes"]
    beat2 = story_trip(2, BEAT2_LABEL, o2, c2, factor)

    have65 = all(o["pop_65plus"] != "" for o in origins)
    pop65_ge90 = (
        sum(int(origin_by[t["geoid"]]["pop_65plus"]) for t in trips if t["band"] == "ge90")
        if have65 else None
    )
    band_tracts = {b: sum(1 for t in trips if t["band"] == b) for b, _ in config.BANDS}
    # Counties in the 90-minute-or-more band, most people 65 and older first. Beat three names
    # the top two as "leading"; build.py checks they lead by tract count too.
    ge90 = {}
    for t in trips:
        if t["band"] == "ge90":
            o = origin_by[t["geoid"]]
            row = ge90.setdefault(o["county_name"], {"county": o["county_name"], "tracts": 0,
                                                    "pop65": 0})
            row["tracts"] += 1
            row["pop65"] += int(o["pop_65plus"]) if have65 else 0
    ge90_by_county = sorted(ge90.values(), key=lambda r: (-r["pop65"], -r["tracts"]))
    leaders = [r["county"] for r in ge90_by_county[:2]]
    # Share of all residents (2020 tract population) within an hour of an included clinic.
    pop_all = sum(int(o["pop_total"]) for o in origins)
    no_people = sum(1 for o in origins if int(o["pop_total"]) == 0)
    drawn = {r["GEOID"] for r in read_csv("drawn_tracts.csv")}
    no_people_drawn = sum(1 for o in origins if int(o["pop_total"]) == 0 and o["geoid"] in drawn)
    pop_within = sum(int(origin_by[t["geoid"]]["pop_total"]) for t in trips
                     if t["band"] in ("lt30", "30to60"))
    share_within_60 = round(100 * pop_within / pop_all)
    calib = json.loads((config.INTERIM / "calibration.json").read_text())

    # Insight figures for beat three and the legend (T082). Aggregates only; no tract values ship
    # (research R8). People 65 and older are the story's subject, so shares use them.
    routed = [t for t in trips if t["unroutable"] != "true" and t["band"]]
    p65 = lambda g: int(origin_by[g]["pop_65plus"]) if have65 else 0  # noqa: E731
    pall = lambda g: int(origin_by[g]["pop_total"])  # noqa: E731
    band_pop65 = {b: sum(p65(t["geoid"]) for t in routed if t["band"] == b) for b, _ in config.BANDS}
    total65 = sum(band_pop65.values())
    share65_within_60 = round(100 * (band_pop65["lt30"] + band_pop65["30to60"]) / total65) if total65 else None
    ge90_geoids = [t["geoid"] for t in routed if t["band"] == "ge90"]
    older_share_ge90 = round(100 * sum(p65(g) for g in ge90_geoids) / sum(pall(g) for g in ge90_geoids))
    older_share_state = round(100 * sum(p65(o["geoid"]) for o in origins) / pop_all)
    median65_state = weighted_median([(float(t["minutes"]), p65(t["geoid"])) for t in routed])
    median65_nw = weighted_median([(float(t["minutes"]), p65(t["geoid"])) for t in routed
                                   if origin_by[t["geoid"]]["county_name"] in kept])
    # The map as a table, by county (T113, FR-048): aggregates only, like the rest of story.json.
    by_county: dict[str, list[dict]] = {}
    for t in routed:
        by_county.setdefault(origin_by[t["geoid"]]["county_name"], []).append(t)
    counties = []
    for name in sorted(by_county):
        ts = by_county[name]
        c65 = sum(p65(t["geoid"]) for t in ts)
        med = weighted_median([(float(t["minutes"]), p65(t["geoid"])) for t in ts])
        g90 = sum(p65(t["geoid"]) for t in ts if t["band"] == "ge90")
        counties.append({"county": name, "pop65": c65,
                         "median65_minutes": None if med is None else round(med),
                         "pop65_ge90": g90, "share65_ge90": round(100 * g90 / c65) if c65 else None})
    ge90_total65 = sum(r["pop65"] for r in ge90_by_county)
    leaders_share = round(100 * sum(r["pop65"] for r in ge90_by_county[:2]) / ge90_total65) if ge90_total65 else None

    story = {
        "built": dt.date.today().isoformat(),
        "headline": HEADLINE,
        "northwoods_counties": kept,
        "northwoods_decisions": decisions,
        "calibration": {
            "factor": calib["factor"],
            "check_trips": calib["check_trips"],
            "reference_service": calib["reference_service"],
            "max_error_minutes": round(max(abs(p["calibrated"] - p["reference"])
                                           for p in calib["per_trip"]), 1),
        },
        "beats": [
            beat1,
            beat2,
            {"beat": 3, "bands": [b for b, _ in config.BANDS], "band_tracts": band_tracts,
             "pop65_ge90": pop65_ge90, "share_within_60": share_within_60,
             "ge90_by_county": ge90_by_county, "ge90_leaders": leaders,
             "leaders_share_ge90": leaders_share,
             "band_pop65": band_pop65, "share65_within_60": share65_within_60,
             "older_share_ge90": older_share_ge90, "older_share_state": older_share_state,
             "median65_minutes_state": None if median65_state is None else round(median65_state),
             "median65_minutes_northwoods": None if median65_nw is None else round(median65_nw)},
        ],
        "counties": counties if have65 else [],
        "unroutable_tracts": sum(1 for t in trips if t["unroutable"] == "true"),
        "no_population_tracts": no_people,
        "no_population_drawn": no_people_drawn,
        # The step text beside each trip map gives the drive times, so these two descriptions
        # leave them out; screen readers heard the same time in nearly every section (T037).
        "alt_text": {
            "first_screen": (
                f"{HEADLINE} The drive from {BEAT1_LABEL}, to the nearest network memory clinic, "
                f"in {c1['city']}, takes about {hours_minutes(beat1['minutes'])}."
            ),
            "beat1": (
                f"Map of the long drive from {BEAT1_LABEL}, to {c1['name']} in {c1['city']}."
            ),
            "beat2": (
                f"Map comparing the two drives: a long one from {BEAT1_LABEL}, to {c1['city']}, "
                f"and a very short one from {BEAT2_LABEL} to a clinic in {c2['city']}."
            ),
            "beat3": (
                "Map of Wisconsin census tracts shaded by drive time to the nearest memory clinic "
                "in the state's network. The longest drives, 90 minutes or more, cluster in the "
                f"Northwoods; {leaders_share}% of the people 65 and older in that band live in "
                f"{' and '.join(leaders)} counties. {HEADLINE} A table of drive times by county "
                "is in the method section at the end of the page."
            ),
        },
    }
    place_data = places_data(clinics)
    # Hand checks of finder places, kept apart from the calibration trips (SC-008).
    place_checks = read_csv("place_checks.csv")
    story["places"] = {
        "count": len(place_data["places"]),
        "unroutable": place_data["unroutable"],
        "checks": len(place_checks),
        "checks_max_error_minutes": round(max(
            abs(float(c["valhalla_minutes"]) * factor - float(c["reference_minutes"]))
            for c in place_checks), 1),
        # SC-008 asks that at least 5 checked places fall within the SC-002 tolerance; any that
        # do not are named in the method note, not hidden (T108).
        "check_misses": [
            {"place": c["label"].split(" to ")[0], "clinic_city": c["label"].split(" to ")[-1],
             "minutes": round(float(c["valhalla_minutes"]) * factor),
             "reference": round(float(c["reference_minutes"]))}
            for c in place_checks
            if not calibrate.passes_sc002(float(c["valhalla_minutes"]) * factor, float(c["reference_minutes"]))
        ],
    }
    (config.SITE_DATA / "places.json").write_text(json.dumps(place_data, separators=(",", ":")) + "\n")
    (config.SITE_DATA / "story.json").write_text(json.dumps(story, indent=2) + "\n")
    (config.SITE_DATA / "sources.json").write_text(json.dumps(sources(clinics), indent=2) + "\n")
    return story
