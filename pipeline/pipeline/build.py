"""Single entry point: raw data to site/public/data (quickstart step 1).

Run from the repo root:
    uv run --project pipeline python -I -m pipeline.build

The build stops with the rule name if any check in contracts/story-data.md fails.
"""

import csv
import json
import sys

from . import calibrate, clinics, config, origins, places, routing, shapes, story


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

    # 3. No Northwoods county has border_closer set, and the list is not empty.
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
    check("beat three leaders lead", not rest or (
        min(r["pop65"] for r in lead) > max(r["pop65"] for r in rest)
        and min(r["tracts"] for r in lead) > max(r["tracts"] for r in rest)), str(rows[:4]))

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
    for c in place_checks:
        t = place_trips.get(c["geoid"])
        check("checked place is a published trip", t is not None and t["clinic_id"] == c["clinic_id"],
              c["label"])
        check("checked place passes SC-002",
              calibrate.passes_sc002(float(c["valhalla_minutes"]) * factor, float(c["reference_minutes"])),
              f"{c['label']}: {float(c['valhalla_minutes']) * factor:.0f} min vs {c['reference_minutes']}")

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

    # 10. Every finder place where a clinic across the state line is closer says so (T078), and
    #     that clinic really is closer.
    places_json = json.loads((config.SITE_DATA / "places.json").read_text())
    with open(config.INTERIM / "place_trips.csv", newline="") as f:
        flagged = sum(1 for r in csv.DictReader(f) if r["border_closer"] == "true" and r["unroutable"] != "true")
    noted = [p for p in places_json["places"] if "border" in p]
    check("every border-closer place has its note", len(noted) == flagged, f"{len(noted)} of {flagged}")
    for p in noted:
        check("border clinic is closer", p["border"][1] <= p["minutes"], p["name"])

    # 11. The legend's 90-minute count is the stat sign's count (T082).
    b3 = data["beats"][2]
    if b3["pop65_ge90"] is not None:
        check("legend and stat sign agree", b3["band_pop65"]["ge90"] == b3["pop65_ge90"],
              f"{b3['band_pop65']['ge90']} vs {b3['pop65_ge90']}")

    if data["beats"][2]["pop65_ge90"] is None:
        warnings.append("No 65+ counts yet (T006): beat three has no count of older adults.")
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
    routing.write_trips(routing.nearest_trips(raw, calibrate.factor()))
    # Find your town (research R13): same clinics, same routing, same calibration factor.
    place_raw = routing.raw_nearest(places.build(), clinics.candidate_sites(rows))
    routing.write_trips(routing.nearest_trips(place_raw, calibrate.factor()), "place_trips.csv")
    shapes.build()
    story.build()
    warnings = run_checks(strict=strict)
    for w in warnings:
        print(f"WARNING: {w}")
    print(f"Build complete. Wrote {config.SITE_DATA}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
