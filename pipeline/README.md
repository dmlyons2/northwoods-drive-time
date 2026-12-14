# Pipeline

Builds every number the page shows, from public data to `site/public/data/`. The design is in
`specs/001-northwoods-drive-time-story/` (plan, research, data model, and the story-data contract).

## Run

From the repository root:

```sh
uv run --project pipeline python -I -m pipeline.build            # warns on unsettled items
uv run --project pipeline python -I -m pipeline.build --strict   # fails on them (use before publishing)
uv run --project pipeline pytest pipeline/tests
```

The site's `node_modules` must exist first (`npm --prefix site install`), because map shapes are
simplified with the mapshaper copy installed there.

Every web request is cached under `data/raw/` with its retrieval date, so a rerun makes no new
requests. Delete a cache folder to fetch fresh data.

## Inputs that need a person

| Input | Status |
|---|---|
| 65+ tract counts (task T006) | Read from the Census bulk DHC file `data/raw/census_dhc_bulk/wi2020.dhc.zip` (264 MB, no key), downloaded 2026-12-14. Download it from the URL in `origins.py` (`BULK_URL`). If it is absent and `CENSUS_API_KEY` is set, the DHC API is used instead. |
| `data/interim/border_clinics.csv` (task T007) | Recorded 2026-12-14 from a hand search of clinic web pages. |
| `data/interim/check_trips.csv` reference times (task T008) | 22 trips checked by hand in Google Maps on 2026-12-08 and 2026-12-14. |
| WAI reuse terms in `data/interim/sources.csv` (task T042) | Pending a reply from WAI. |

## Public server limits

The FOSSGIS Valhalla server rejects matrix requests with any source and target more than 150 km
apart, caps a matrix at 100 cells, and leaves long road paths blank. `routing.py` batches around
the first two and sends long pairs to the route endpoint one at a time. Island tracts with no
road link are marked `unroutable`.
