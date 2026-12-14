"""Place rules (task T055): data-model.md Place and Place trip, contract places.json.

The parsing tests use a small hand-made gazetteer sample. The output tests read the files the
last build wrote, and skip if places have not been built yet.
"""

import csv
import json

import pytest

from pipeline import config, places

HEADER = "USPS\tGEOID\tANSICODE\tNAME\tFUNCSTAT\tALAND\tAWATER\tALAND_SQMI\tAWATER_SQMI\tINTPTLAT\tINTPTLONG   \n"
SAMPLE = HEADER + "".join(
    "\t".join(row) + "\n"
    for row in [
        ["WI", "5512545400", "x", "Lincoln town", "A", "100", "0", "1", "0", "45.9", "-89.3"],
        ["WI", "5507345425", "x", "Lincoln town", "A", "100", "0", "1", "0", "44.9", "-90.1"],
        ["WI", "5506936650", "x", "Marshfield city", "A", "100", "0", "1", "0", "44.66", "-90.17"],
        ["WI", "5514136650", "x", "Marshfield city", "A", "100", "0", "1", "0", "44.67", "-90.17"],
        ["WI", "5507948500", "x", "Maple Bluff village", "A", "100", "0", "1", "0", "43.1", "-89.4"],
        ["WI", "5507900000", "x", "County subdivisions not defined", "F", "0", "5", "0", "1", "44.0", "-87.0"],
        ["MI", "2604300000", "x", "Breitung township", "A", "100", "0", "1", "0", "45.8", "-88.0"],
    ]
)
COUNTIES = {"125": "Vilas", "073": "Marathon", "069": "Lincoln", "141": "Wood", "079": "Milwaukee"}


def test_parse_name_splits_kind():
    assert places.parse_name("Lincoln town") == ("Lincoln", "town")
    assert places.parse_name("Wisconsin Rapids city") == ("Wisconsin Rapids", "city")
    assert places.parse_name("Maple Bluff village") == ("Maple Bluff", "village")
    assert places.parse_name("County subdivisions not defined") is None


def test_gazetteer_rows_keep_wisconsin_land_and_county_parts():
    rows = places.rows_from_gazetteer(SAMPLE, COUNTIES)
    assert len(rows) == 5  # no water-only row, no Michigan row
    lincolns = [r for r in rows if r["name"] == "Lincoln"]
    assert {r["county_name"] for r in lincolns} == {"Vilas", "Marathon"}
    marshfield = [r for r in rows if r["name"] == "Marshfield"]
    assert {r["county_name"] for r in marshfield} == {"Lincoln", "Wood"}
    assert all(r["kind"] in places.KINDS for r in rows)


def _built(name):
    path = config.INTERIM / name
    if not path.exists():
        pytest.skip(f"{name} not built yet")
    with open(path, newline="") as f:
        return list(csv.DictReader(f))


def test_every_routed_place_band_matches_minutes():
    trips = [t for t in _built("place_trips.csv") if t["unroutable"] == "false"]
    assert trips
    for t in trips:
        assert t["band"] == config.band_for(float(t["minutes"])), t["geoid"]


def test_places_json_points_to_included_clinics_and_has_no_population():
    path = config.SITE_DATA / "places.json"
    if not path.exists():
        pytest.skip("places.json not built yet")
    data = json.loads(path.read_text())
    assert data["places"]
    for p in data["places"]:
        assert 0 <= p["clinic"] < len(data["clinics"])
        assert p["band"] == config.band_for(p["minutes"])
        assert not any("pop" in k for k in p)


def test_source_rows_reject_a_split_name():
    import pytest

    from pipeline.story import check_source_rows

    good = {"name": "A", "publisher": "B", "vintage": "2020", "url": "https://x.test/",
            "retrieved": "2026-12-14", "terms": "t", "page_obligation": "p"}
    check_source_rows([good])
    split = {"name": "A (cities", "publisher": " villages", "vintage": " and towns)",
             "url": "U.S. Census Bureau", "retrieved": "2020", "terms": "https://x.test/",
             "page_obligation": "2026-12-14", None: ["t", "p"]}
    with pytest.raises(ValueError):
        check_source_rows([split])
