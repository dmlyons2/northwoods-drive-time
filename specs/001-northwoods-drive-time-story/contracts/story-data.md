# Contract: story data handed from the pipeline to the page

The pipeline writes these files to `site/public/data/`. The page reads only these files. Every number the page shows comes from them, so no value is typed into the page by hand (Principle V, FR-010).

## `story.json`

```json
{
  "built": "2026-12-20",
  "headline": "In Wisconsin's Northwoods, the nearest memory clinic is close to two hours away.",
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

## `tracts.topojson`

Simplified 2020 Wisconsin tract shapes with one property per tract: `band`. No tract-level population or minute values ship to the page, which keeps the shipped data aggregated (R8).

## `context.topojson`

State outline, county lines, and major highways for orientation, plus clinic points with `name`, `city`, and `included` set to true only.

## `route-beat1.geojson`, `route-beat2.geojson`

One LineString each, simplified for drawing, ordered from origin to clinic so the route can draw progressively.

## `sources.json`

Built from `data/interim/sources.csv`: `name`, `publisher`, `vintage`, `url`, `retrieved`, and `page_obligation` per source. The page renders the sources section and the OpenStreetMap attribution from this file.

## Build checks

The pipeline fails the build if any of these is false:

- Every story trip appears in `check_trips.csv` and passes SC-002.
- No restricted clinic appears in `context.topojson` or as a story destination.
- No Northwoods county has `border_closer` set.
- Every source in `sources.json` has a non-empty `terms`.
