# Data model: Northwoods memory clinic drive-time story

Phase 1 output for [plan.md](plan.md). Entities follow the spec's Key Entities. Files under `data/interim/` are tracked. Files under `data/raw/` are not.

## Clinic

One row per physical clinic site. File: `data/interim/clinics.csv`.

| Field | Type | Rule |
|---|---|---|
| `clinic_id` | string | Unique slug. WAI rows reuse the WAI page slug. |
| `name` | string | As published by the source. |
| `street`, `city`, `state`, `zip` | string | `state` is WI, MI, or MN. |
| `lat`, `lon` | number | Geocoded. `geocode_source` records how. |
| `network` | enum | `wai` or `border`. |
| `access` | enum | `public` or `restricted`. VA clinics are `restricted`. |
| `included` | boolean | True only when `access` is `public` (FR-006). |
| `source_url` | string | Page the row came from. |
| `retrieved` | date | When the source was read. |

Validation:
- Sites listed under more than one WAI county page (Marshfield) appear once.
- Exactly the 4 VA clinics have `access = restricted` unless the WAI list changes. A change must be noted in the method note.
- Every `border` row has a `source_url`.

## Origin

One row per 2020 Wisconsin census tract. File: `data/interim/origins.csv`.

| Field | Type | Rule |
|---|---|---|
| `geoid` | string | 11-digit tract GEOID. |
| `county_fips`, `county_name` | string | From the GEOID and Census county names. |
| `lat`, `lon` | number | Census 2020 tract center of population. |
| `pop_total` | integer | From the population center file. |
| `pop_65plus` | integer | DHC P12 sum of the 65-and-older age groups. |

## Trip

One row per origin with its nearest included clinic. File: `data/interim/trips.csv`.

| Field | Type | Rule |
|---|---|---|
| `geoid` | string | Foreign key to Origin. |
| `clinic_id` | string | Nearest included clinic by calibrated drive time. |
| `raw_minutes` | number | Valhalla duration. |
| `minutes` | number | `raw_minutes` times the calibration factor. |
| `band` | enum | `lt30`, `30to60`, `60to90`, `ge90`, from `minutes`. |
| `runner_up_clinic_id`, `runner_up_minutes` | string, number | Second-nearest included clinic, for tie review. |
| `border_closer` | boolean | True if a border clinic beats `clinic_id`. |
| `unroutable` | boolean | True if Valhalla could not snap the origin to a road. Such rows are listed in the method note. |

## Check trip

One row per hand check against an independent mapping service. File: `data/interim/check_trips.csv`, which extends the existing `validation_results.csv`.

| Field | Type | Rule |
|---|---|---|
| `label` | string | Plain name, such as "Forest County to Green Bay". |
| `geoid`, `clinic_id` | string | The same origin and clinic as the Trip. |
| `setting` | enum | `rural`, `small_city`, `urban`. |
| `valhalla_minutes`, `reference_minutes` | number | Reference is the mapping service's typical time. |
| `reference_service`, `checked` | string, date | Who and when. |

The calibration factor is the median of `reference_minutes / valhalla_minutes` over all check trips. It is written to `data/interim/calibration.json` with the trip count and the factor.

## Story trip

The named trips in beats one and two. Each MUST also be a Check trip that passes SC-002. File: `data/interim/story_trips.json`.

| Field | Type | Rule |
|---|---|---|
| `beat` | integer | 1 or 2. |
| `origin_label` | string | Such as "near Crandon, Forest County". |
| `geoid`, `clinic_id` | string | Keys to Origin and Clinic. |
| `minutes` | number | Calibrated, rounded to the minute for display. |
| `route` | GeoJSON LineString | Valhalla route shape, simplified for drawing. |

## Place

One row per 2020 Wisconsin county subdivision with land area: a city, village, or town (spec Story 5, research R13). File: `data/interim/places.csv`.

| Field | Type | Rule |
|---|---|---|
| `geoid` | string | 10-digit county subdivision GEOID. The first 5 digits are the county. |
| `name` | string | Gazetteer name without the kind, such as "Lincoln". |
| `kind` | enum | `city`, `village`, or `town`, from the gazetteer name. |
| `county_name` | string | From the GEOID and Census county names. |
| `lat`, `lon` | number | Gazetteer internal point. |

Validation:
- Rows with no land area are dropped.
- A city or village that spans counties has one row per county part, each with its own GEOID.

## Place trip

One row per place with its nearest included clinic. File: `data/interim/place_trips.csv`. Same fields and rules as Trip, keyed by the place `geoid`. A place whose point cannot be routed has `unroutable` set, is left out of `places.json`, and is counted in the method note.

## Northwoods

A stated county list, held in the story data so the page and the method note use the same list. Starts as Florence, Forest, Vilas, and Oneida. A county leaves the list if its calibrated time falls under 90 minutes. Since 2026-12-15, `border_closer` no longer removes a county (FR-007, T086); border clinics are still routed and recorded, and cited as neurology outside the state network.

## Composite caregiver

Text only, in the story content: a first name, a relationship (adult child and parent), and the visible composite label (FR-008). It has no data fields and no link to any record.

## Source record

One row per dataset. File: `data/interim/sources.csv`, with `name`, `publisher`, `vintage`, `url`, `retrieved`, `terms`, and `page_obligation`. The page's sources section is built from this file, so a source cannot appear on the page without a terms entry (FR-011, FR-012).
