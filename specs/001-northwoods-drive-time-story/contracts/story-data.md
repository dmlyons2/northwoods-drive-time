# Contract: story data handed from the pipeline to the page

The pipeline writes these files to `site/public/data/`. The page reads only these files. Every number the page shows comes from them, so no value is typed into the page by hand (Principle V, FR-010).

## `story.json`

```json
{
  "built": "2026-12-20",
  "headline": "In Wisconsin's Northwoods, the nearest memory clinic open to the public is close to two hours away.",
  "northwoods_counties": ["Florence", "Forest", "Vilas", "Oneida"],
  "calibration": { "factor": 0.91, "check_trips": 20, "reference_service": "Google Maps" },
  "beats": [
    {
      "beat": 1,
      "origin_label": "near Crandon, Forest County",
      "clinic_name": "Prevea Health Clinic",
      "clinic_city": "Green Bay",
      "minutes": 116,
      "route_file": "route-beat1.geojson",
      "caregiver_label": "A composite story. The trip starts at a census population center, not a real home."
    },
    { "beat": 2, "origin_label": "Madison", "clinic_name": "…", "clinic_city": "Madison", "minutes": 9, "route_file": "route-beat2.geojson" },
    { "beat": 3, "bands": ["lt30", "30to60", "60to90", "ge90"], "pop65_ge90": 0 }
  ],
  "alt_text": {
    "first_screen": "…states the headline…",
    "beat1": "…", "beat2": "…", "beat3": "…"
  }
}
```

The values shown are placeholders for shape only. Rules:

- `minutes` values are calibrated and rounded to whole minutes.
- `headline` and every `alt_text` entry state the finding in words (FR-016).
- `northwoods_counties` matches the method note exactly.
- Beat one carries `round_trip_minutes`, twice `minutes` (T082).
- Beat three carries aggregates only (T082): `band_pop65` (people 65 and older per band), `share65_within_60`, `older_share_ge90` and `older_share_state` (percent of residents 65 and older), `median65_minutes_state` and `median65_minutes_northwoods` (the drive half of people 65 and older live within), and `leaders_share_ge90`. No tract values ship (research R8).
- `border_closer` gives the count of tracts where a checked border clinic is closer, and their counties, most tracts first (T079).

## `tracts.topojson`

Simplified 2020 Wisconsin tract shapes with one property per tract: `band`. No tract-level population or minute values ship to the page, which keeps the shipped data aggregated (R8).

## `context.topojson`

State outline, county lines, and major highways for orientation, plus clinic points with `name`, `city`, and `included` set to true only.

## `route-beat1.geojson`, `route-beat2.geojson`

One LineString each, simplified for drawing, ordered from origin to clinic so the route can draw progressively.

## `places.json`

The find-your-town lookup (spec Story 5, research R13). Loaded after the map files.

```json
{
  "clinics": [{ "name": "Prevea Health Clinic", "city": "Green Bay", "lat": 44.5, "lon": -88.0 }],
  "places": [
    { "name": "Lincoln", "kind": "town", "county": "Vilas", "lat": 45.9, "lon": -89.3, "minutes": 104, "band": "ge90", "clinic": 0 }
  ],
  "border_clinics": [{ "name": "Essentia Health-Duluth Clinic 3rd Street", "city": "Duluth", "state": "Minnesota" }],
  "unroutable": 0
}
```

A place where a checked border clinic is closer also carries `"border": [index, minutes]`, an index into `border_clinics` and the calibrated whole minutes to it (FR-029, T078).

The values shown are placeholders for shape only. Rules:

- `clinic` is an index into `clinics`. Only included clinics appear (FR-006).
- `minutes` are calibrated and rounded to whole minutes, with `band` from the same cut points as the tracts.
- No population values ship. Place minutes are published, by design, so the finder can answer; tract minutes still do not ship.

## `sources.json`

Built from `data/interim/sources.csv`: `name`, `publisher`, `vintage`, `url`, `retrieved`, and `page_obligation` per source. The page renders the sources section and the OpenStreetMap attribution from this file.

## Build checks

The pipeline fails the build if any of these is false:

- Every story trip appears in `check_trips.csv` and passes SC-002.
- No restricted clinic appears in `context.topojson` or as a story destination.
- No Northwoods county has `border_closer` set.
- Every source in `sources.json` has a non-empty `terms`.
- Every place in `places.json` points to an included clinic, and its `band` matches its `minutes`.
- Every place flagged `border_closer` in `place_trips.csv` has a `border` pair, and that clinic is no farther than the included one (T078).
- Beat three's `band_pop65.ge90` equals `pop65_ge90`, so the legend and the stat sign agree (T082).
- Every tract with no residents that the map draws has no land area in the boundary file, and
  `story.json` `no_population_drawn` counts them (T076).
