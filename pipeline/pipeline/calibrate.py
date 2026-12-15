"""Calibrate Valhalla drive times against hand-checked reference trips (research R2).

Input:  data/interim/check_trips.csv   data-model.md Check trip rows (reference times by hand)
Output: data/interim/check_trips.csv   with valhalla_minutes filled in
        data/interim/calibration.json  factor (median reference / Valhalla) and trip count
"""

import csv
import json
import statistics

from . import config, routing

FIELDS = [
    "label", "geoid", "clinic_id", "setting", "o_lat", "o_lon", "d_lat", "d_lon",
    "valhalla_minutes", "reference_minutes", "reference_service", "checked",
]
SETTINGS = {"rural", "small_city", "urban"}


def passes_sc002(minutes: float, reference: float) -> bool:
    """SC-002: within 10 minutes or 10 percent of the reference, whichever is larger."""
    return abs(minutes - reference) <= max(10.0, 0.10 * reference)


def load_checks() -> list[dict]:
    with open(config.INTERIM / "check_trips.csv", newline="") as f:
        rows = list(csv.DictReader(f))
    for r in rows:
        if r["setting"] not in SETTINGS:
            raise ValueError(f"{r['label']}: setting {r['setting']!r} not in {sorted(SETTINGS)}")
        if not r["reference_minutes"]:
            raise ValueError(f"{r['label']}: no reference_minutes recorded")
    return rows


def build() -> dict:
    rows = load_checks()
    for r in rows:
        origin = {"lat": r["o_lat"], "lon": r["o_lon"]}
        dest = {"lat": r["d_lat"], "lon": r["d_lon"]}
        r["valhalla_minutes"] = round(routing.route(origin, dest)[0], 1)
    ratios = [float(r["reference_minutes"]) / float(r["valhalla_minutes"]) for r in rows]
    factor = round(statistics.median(ratios), 4)
    with open(config.INTERIM / "check_trips.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(rows)
    result = {
        "factor": factor,
        "check_trips": len(rows),
        "reference_service": sorted({r["reference_service"] for r in rows}),
        "checked": sorted({r["checked"] for r in rows}),
        "per_trip": [
            {
                "label": r["label"],
                "setting": r["setting"],
                "calibrated": round(float(r["valhalla_minutes"]) * factor, 1),
                "reference": float(r["reference_minutes"]),
                "passes_sc002": passes_sc002(float(r["valhalla_minutes"]) * factor,
                                             float(r["reference_minutes"])),
            }
            for r in rows
        ],
    }
    (config.INTERIM / "calibration.json").write_text(json.dumps(result, indent=2) + "\n")
    return result


def refresh_place_checks() -> list[dict]:
    """Recompute the Valhalla minutes of the finder's hand checks (SC-008) with today's routing,
    so a routing change can never leave them stale (T108). Reference times stay as recorded."""
    path = config.INTERIM / "place_checks.csv"
    with open(path, newline="") as f:
        rows = list(csv.DictReader(f))
    for r in rows:
        origin = {"lat": r["o_lat"], "lon": r["o_lon"]}
        dest = {"lat": r["d_lat"], "lon": r["d_lon"]}
        r["valhalla_minutes"] = round(routing.route(origin, dest)[0], 1)
    with open(path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(rows)
    return rows


def factor() -> float:
    return json.loads((config.INTERIM / "calibration.json").read_text())["factor"]
