"""Pipeline rule tests (tasks T018): contract build checks and data-model rules.

These read the files the last build wrote. Run after `python -I -m pipeline.build`.
"""

import csv
import json

import pytest

from pipeline import build, calibrate, clinics, config, routing


def read(name):
    with open(config.INTERIM / name, newline="") as f:
        return list(csv.DictReader(f))


@pytest.fixture(scope="module")
def story():
    return json.loads((config.SITE_DATA / "story.json").read_text())


def test_va_clinics_are_restricted_and_excluded():
    rows = read("clinics.csv")
    va = [r for r in rows if clinics.is_restricted(r["name"])]
    assert len([r for r in va if r["network"] == "wai"]) == 4
    assert all(r["access"] == "restricted" and r["included"] == "false" for r in va)


def test_border_clinics_never_included_and_cited():
    for r in read("clinics.csv"):
        if r["network"] == "border":
            assert r["included"] == "false"
            assert r["source_url"].startswith("https://")


def test_every_trip_goes_to_an_included_clinic():
    included = {r["clinic_id"] for r in read("clinics.csv") if r["included"] == "true"}
    for t in read("trips.csv"):
        if t["unroutable"] == "false":
            assert t["clinic_id"] in included


def test_band_matches_minutes():
    for t in read("trips.csv"):
        if t["minutes"]:
            assert t["band"] == config.band_for(float(t["minutes"]))


def test_story_trips_pass_sc002(story):
    checks = {(r["geoid"], r["clinic_id"]): r for r in read("check_trips.csv")}
    factor = story["calibration"]["factor"]
    for beat in story["beats"][:2]:
        row = checks[(beat["geoid"], beat["clinic_id"])]
        assert calibrate.passes_sc002(float(row["valhalla_minutes"]) * factor,
                                      float(row["reference_minutes"]))


def test_northwoods_rule(story):
    kept = {d["county"] for d in story["northwoods_decisions"] if d["kept"]}
    assert kept == set(story["northwoods_counties"])
    for d in story["northwoods_decisions"]:
        if d["kept"]:
            assert d["minutes"] >= config.NORTHWOODS_MIN_MINUTES


def test_no_tract_level_values_shipped():
    tracts = json.loads((config.SITE_DATA / "tracts.topojson").read_text())
    for obj in tracts["objects"].values():
        for g in obj["geometries"]:
            assert set(g.get("properties", {})) <= {"band"}


def test_sources_have_terms():
    for s in json.loads((config.SITE_DATA / "sources.json").read_text()):
        assert s["terms"].strip()


def test_contract_checks_pass_non_strict():
    build.run_checks(strict=False)


def test_sc002_rule():
    assert calibrate.passes_sc002(110, 100)
    assert calibrate.passes_sc002(108, 100)
    assert not calibrate.passes_sc002(115, 100)
    assert calibrate.passes_sc002(19, 10)
    assert not calibrate.passes_sc002(21, 10)


def test_polyline6_decoder():
    # Two points: (lat 1.0, lon 2.0) then (lat 1.5, lon 2.5), polyline6.
    def enc(v):
        v = ~(v << 1) if v < 0 else v << 1
        out = ""
        while v >= 0x20:
            out += chr((0x20 | (v & 0x1F)) + 63)
            v >>= 5
        return out + chr(v + 63)

    pts = [(1_000_000, 2_000_000), (1_500_000, 2_500_000)]
    s, prev = "", (0, 0)
    for lat, lon in pts:
        s += enc(lat - prev[0]) + enc(lon - prev[1])
        prev = (lat, lon)
    assert routing.decode_polyline6(s) == [[2.0, 1.0], [2.5, 1.5]]


def test_every_populated_tract_has_a_routed_trip():
    """Guards the bug where nearby border clinics crowded out every Wisconsin clinic."""
    trips = {t["geoid"]: t for t in read("trips.csv")}
    for o in read("origins.csv"):
        if int(o["pop_total"]) > 0:
            t = trips[o["geoid"]]
            assert t["unroutable"] == "false", f"{o['geoid']} ({o['county_name']}) is unroutable"
            assert t["clinic_id"], o["geoid"]


def test_zero_population_tracts_have_no_trip():
    trips = {t["geoid"] for t in read("trips.csv")}
    for o in read("origins.csv"):
        if int(o["pop_total"]) == 0:
            assert o["geoid"] not in trips
