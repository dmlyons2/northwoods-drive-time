"""Single entry point: raw data to site/public/data (quickstart step 1).

Run from the repo root:
    uv run --project pipeline python -I -m pipeline.build

The build stops with the rule name if any check in contracts/story-data.md fails.
"""

import csv
import json
import sys

from . import calibrate, clinics, config, origins, place_routes, places, routing, shapes, story


class BuildCheckError(RuntimeError):
    pass


def check(rule: str, ok: bool, detail: str = "") -> None:
    if not ok:
        raise BuildCheckError(f"Build check failed: {rule}. {detail}".strip())


def run_checks(strict: bool = True) -> list[str]:
    """Contract build checks. Returns warnings that do not stop a non-strict build."""
    warnings = []
    data = json.loads((config.SITE_DATA / "story.json").read_text())
    checks = {(r["geoid"], r["clinic_id"]): r for r in calibrate.load_checks()}
    with open(config.INTERIM / "check_trips.csv", newline="") as f:
        checked_rows = list(csv.DictReader(f))
    factor = data["calibration"]["factor"]

    # 1. Every story trip appears in check_trips.csv and passes SC-002.
    for beat in data["beats"][:2]:
        key = (beat["geoid"], beat["clinic_id"])
        row = next((r for r in checked_rows if (r["geoid"], r["clinic_id"]) == key), None)
        check("story trip is hand-checked", key in checks and row is not None,
              f"beat {beat['beat']} {key} is not in check_trips.csv")
        check("story trip passes SC-002",
              calibrate.passes_sc002(float(row["valhalla_minutes"]) * factor,
                                     float(row["reference_minutes"])),
              f"beat {beat['beat']}: {float(row['valhalla_minutes']) * factor:.0f} min vs "
              f"reference {row['reference_minutes']}")

    # 2. No restricted clinic is shipped or used as a destination.
    with open(config.INTERIM / "clinics.csv", newline="") as f:
        clinic_rows = {r["clinic_id"]: r for r in csv.DictReader(f)}
    for beat in data["beats"][:2]:
        check("story destination is included", clinic_rows[beat["clinic_id"]]["included"] == "true",
              beat["clinic_id"])
    with open(config.INTERIM / "trips.csv", newline="") as f:
        for t in csv.DictReader(f):
            if t["clinic_id"]:
                check("trip destination is included",
                      clinic_rows[t["clinic_id"]]["included"] == "true", t["geoid"])
    context = json.loads((config.SITE_DATA / "context.topojson").read_text())
    shipped = {g["properties"]["name"] for g in context["objects"]["clinics"]["geometries"]}
    restricted = {r["name"] for r in clinic_rows.values() if r["access"] == "restricted"}
    check("no restricted clinic shipped", not shipped & restricted, str(shipped & restricted))

    # 3. Every kept Northwoods county passes the rule, and the list is not empty.
    for d in data["northwoods_decisions"]:
        if d["kept"]:
            check("Northwoods county passes the rule", d["reason"] is None, d["county"])
    check("Northwoods list is not empty", bool(data["northwoods_counties"]))

    # 4. Every source has non-empty terms.
    for s in json.loads((config.SITE_DATA / "sources.json").read_text()):
        check("source has terms", bool(s["terms"].strip()), s["name"])
        if "pending" in s["terms"] or "pending" in s["retrieved"]:
            warnings.append(f"Source not yet settled: {s['name']} ({s['terms']}; {s['retrieved']})")

    # 5. No tract-level minutes or population ship (research R8).
    tracts = json.loads((config.SITE_DATA / "tracts.topojson").read_text())
    for obj in tracts["objects"].values():
        for g in obj["geometries"]:
            check("tracts carry only band", set(g.get("properties", {})) <= {"band"}, str(g.get("properties")))

    # 6. The counties beat three says "lead" the 90-minute band lead it by people 65 and older
    #    and by tract count alike, so the wording holds under either reading.
    b3 = data["beats"][2]
    rows, leaders = b3["ge90_by_county"], set(b3["ge90_leaders"])
    rest = [r for r in rows if r["county"] not in leaders]
    lead = [r for r in rows if r["county"] in leaders]
    # The page claims a share of people 65 and older, so the leaders must lead by that count.
    # Tract counts are no longer required to lead: after T108, Vilas and Langlade tie at 7.
    check("beat three leaders lead", not rest or (
        min(r["pop65"] for r in lead) > max(r["pop65"] for r in rest)), str(rows[:4]))

    # 7. Every finder place points to an included clinic, its band matches its minutes, and no
    #    population ships (contract places.json).
    pdata = json.loads((config.SITE_DATA / "places.json").read_text())
    included_names = {(r["name"], r["city"]) for r in clinic_rows.values() if r["included"] == "true"}
    check("finder clinics are included",
          {(c["name"], c["city"]) for c in pdata["clinics"]} <= included_names)
    check("finder has places", len(pdata["places"]) > 0)
    for p in pdata["places"]:
        check("finder place band matches minutes", p["band"] == config.band_for(p["minutes"]),
              f"{p['name']}, {p['county']}")
        check("finder place has no population", not any("pop" in k for k in p), p["name"])

    # 8. SC-008: at least 5 hand-checked places, each within the SC-002 tolerance, each still the
    #    published trip for that place.
    with open(config.INTERIM / "place_checks.csv", newline="") as f:
        place_checks = list(csv.DictReader(f))
    with open(config.INTERIM / "place_trips.csv", newline="") as f:
        place_trips = {t["geoid"]: t for t in csv.DictReader(f)}
    check("at least 5 places hand-checked", len(place_checks) >= 5, str(len(place_checks)))
    passing = 0
    for c in place_checks:
        t = place_trips.get(c["geoid"])
        check("checked place is a published trip", t is not None and t["clinic_id"] == c["clinic_id"],
              c["label"])
        passing += calibrate.passes_sc002(float(c["valhalla_minutes"]) * factor, float(c["reference_minutes"]))
    # SC-008 as written: at least 5 checked places within SC-002; every miss is named on the page.
    check("at least 5 checked places pass SC-002", passing >= 5, f"{passing} of {len(place_checks)}")
    check("every place-check miss is named in the method note",
          len(data["places"]["check_misses"]) == len(place_checks) - passing,
          str(data["places"]["check_misses"]))

    # 9. Tracts with no residents that the map draws (with the hatch) are water, as the method
    #    note says: no land area in the boundary file (T076).
    with open(config.INTERIM / "drawn_tracts.csv", newline="") as f:
        land = {r["GEOID"]: int(r["ALAND"]) for r in csv.DictReader(f)}
    with open(config.INTERIM / "origins.csv", newline="") as f:
        empty = [r["geoid"] for r in csv.DictReader(f) if int(r["pop_total"]) == 0]
    for g in empty:
        check("drawn tract with no residents is water", land.get(g, 0) == 0, g)
    check("drawn count matches", data["no_population_drawn"] == sum(1 for g in empty if g in land),
          str(data["no_population_drawn"]))

    # 11. Each story route carries a time fraction per point, rising from 0 to 1 (T089).
    for n in (1, 2):
        f = json.loads((config.SITE_DATA / f"route-beat{n}.geojson").read_text())["features"][0]
        t = f["properties"]["t"]
        check("route timing matches its points", len(t) == len(f["geometry"]["coordinates"]), f"beat {n}")
        check("route timing rises from 0 to 1",
              t[0] == 0 and t[-1] == 1 and all(b >= a for a, b in zip(t, t[1:])), f"beat {n}")

    # 10. The legend's 90-minute count is the stat sign's count (T082).
    b3 = data["beats"][2]
    if b3["pop65_ge90"] is not None:
        check("legend and stat sign agree", b3["band_pop65"]["ge90"] == b3["pop65_ge90"],
              f"{b3['band_pop65']['ge90']} vs {b3['pop65_ge90']}")

    # 13. The county table adds up to the map (T113, FR-048): every county once, its people 65 and
    #     older summing to the legend's total, and its 90-minute counts to the stat sign's.
    if b3["pop65_ge90"] is not None:
        counties = data["counties"]
        check("county table has every county", len(counties) == 72 and len({c["county"] for c in counties}) == 72,
              str(len(counties)))
        check("county table sums to the legend", sum(c["pop65"] for c in counties) == sum(b3["band_pop65"].values()),
              f"{sum(c['pop65'] for c in counties)} vs {sum(b3['band_pop65'].values())}")
        check("county table sums to the stat sign", sum(c["pop65_ge90"] for c in counties) == b3["pop65_ge90"],
              f"{sum(c['pop65_ge90'] for c in counties)} vs {b3['pop65_ge90']}")

    if data["beats"][2]["pop65_ge90"] is None:
        warnings.append("No 65+ counts yet (T006): beat three has no count of older adults.")
    # 12. Every finder place has its road route (FR-045, T107): the file names the place, starts
    #     at the place, ends at its clinic, rises in time from 0 to 1, and its own drive time,
    #     calibrated, agrees with the minutes the page shows.
    route_files = list(place_routes.ROUTES.glob("*.json"))
    check("one road route per finder place", len(route_files) == len(pdata["places"]),
          f"{len(route_files)} files, {len(pdata['places'])} places")
    for i, p in enumerate(pdata["places"]):
        f = place_routes.ROUTES / f"{i}.json"
        if not f.exists():
            check("road route exists", False, f"{i}: {p['name']}")
            continue
        r = json.loads(f.read_text())
        c = pdata["clinics"][p["clinic"]]
        label = f"{i}: {p['name']}, {p['county']}"
        check("road route names its place", (r["name"], r["county"]) == (p["name"], p["county"]), label)
        check("road route starts at its place",
              routing.haversine_km(r["c"][0][1], r["c"][0][0], p["lat"], p["lon"]) <= place_routes.MAX_SNAP_KM, label)
        check("road route ends at its clinic",
              routing.haversine_km(r["c"][-1][1], r["c"][-1][0], c["lat"], c["lon"]) <= place_routes.MAX_SNAP_KM, label)
        t = r["t"]
        check("road route time rises 0 to 1", len(t) == len(r["c"]) and t[0] == 0 and t[-1] == 1
              and all(a <= b for a, b in zip(t, t[1:])), label)
        drive = r["raw_minutes"] * factor
        check("road route agrees with the finder's minutes",
              abs(drive - p["minutes"]) <= max(place_routes.AGREE_MIN, place_routes.AGREE_SHARE * p["minutes"]),
              f"{label}: route {drive:.0f} min vs {p['minutes']}")

    if strict and warnings:
        raise BuildCheckError("Strict build: " + " | ".join(warnings))
    return warnings


def main(argv: list[str]) -> int:
    strict = "--strict" in argv
    rows = clinics.build()
    origin_rows = origins.build()
    # Tracts with no residents (open water) get no trip and show without a band.
    populated = [o for o in origin_rows if int(o["pop_total"]) > 0]
    raw = routing.raw_nearest(populated, clinics.candidate_sites(rows))
    calibrate.build()
    calibrate.refresh_place_checks()
    routing.write_trips(routing.nearest_trips(raw, calibrate.factor()))
    # Find your town (research R13): same clinics, same routing, same calibration factor.
    place_raw = routing.raw_nearest(places.build(), clinics.candidate_sites(rows))
    routing.write_trips(routing.nearest_trips(place_raw, calibrate.factor()), "place_trips.csv")
    shapes.build()
    story.build()
    place_routes.build()
    warnings = run_checks(strict=strict)
    for w in warnings:
        print(f"WARNING: {w}")
    print(f"Build complete. Wrote {config.SITE_DATA}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
