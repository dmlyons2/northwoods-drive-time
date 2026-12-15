# Close to two hours: memory clinics and Wisconsin's Northwoods

In Wisconsin's Northwoods, the nearest memory clinic in the state's network is close to two hours
away. This scroll story follows one drive from near Crandon to Green Bay, compares it with
downtown Madison, shades every census tract in the state by drive time, and lets you look up any
Wisconsin city, village, or town.

**Read it:** https://dmlyons2.github.io/northwoods-drive-time/

An entry in UW-Madison's Bucky's Data Viz Challenge 2027 (faculty and staff), by Dave Lyons,
UW-Madison.

## How it is made

1. **Data.** The pipeline in `pipeline/` reads public data: the Wisconsin Alzheimer's Institute
   memory clinic list, 2020 Census tract population centers and ages, Census place and boundary
   files, and OpenStreetMap roads routed with Valhalla. It calibrates drive times against Google
   Maps and writes every number the page shows.
2. **Tables.** Intermediate tables, including each tract's trip, live in `data/interim/`.
   `data/interim/sources.csv` lists every source with its retrieval date and terms.
3. **Page.** `site/` builds the page with Vite, D3, TopoJSON, Scrollama, and GSAP, from the data
   files the pipeline writes to `site/public/data/`. Those files are committed, so the page builds
   without running the pipeline.

The method, its limits, and the sources are also at the bottom of the page itself.

## Repository layout

| Path | What it holds |
| --- | --- |
| `site/` | The page: HTML, styles, scripts, Playwright tests, and the committed story data. |
| `pipeline/` | The Python data pipeline and its tests. Details in [pipeline/README.md](pipeline/README.md). |
| `data/interim/` | Tables the pipeline reads and writes. Raw downloads (`data/raw/`) are not committed. |
| `specs/001-northwoods-drive-time-story/` | The specification, plan, research notes, tasks, and the records listed below. |
| `specs/ideas/` | The idea brief the project started from. |
| `explore/` | Early exploratory scripts, not part of the build. |
| `.github/workflows/pages.yml` | Builds `site/` and deploys it to GitHub Pages, run by hand. |

## Run the page

You need Node.js 22 or later and Google Chrome (the tests drive Chrome).

```sh
npm --prefix site ci
npm --prefix site run dev          # local preview
npm --prefix site run check        # palette check, then Playwright and axe-core tests at laptop and phone sizes
npm --prefix site run load-time    # first-screen load time on broadband and slow 4G
```

## Rebuild the data

You need `uv` with Python 3.12 or later, and `site/node_modules` (the pipeline uses the
mapshaper copy installed there).

```sh
uv run --project pipeline python -I -m pipeline.build --strict
uv run --project pipeline pytest pipeline/tests
```

A rebuild from a clean clone fetches everything again, because `data/raw/` is not committed:

- The Census age counts come from the bulk DHC file (264 MB). [pipeline/README.md](pipeline/README.md)
  says where to get it; with `CENSUS_API_KEY` set, the pipeline uses the Census API instead.
- Routing uses the public FOSSGIS Valhalla server, one request at a time with a pause between
  them, and takes several hours. Every response is cached in `data/raw/`, so later runs make no
  new requests.

`--strict` stops the build if any check in
[contracts/story-data.md](specs/001-northwoods-drive-time-story/contracts/story-data.md) fails.

## Records

| File | What it records |
| --- | --- |
| [spec.md](specs/001-northwoods-drive-time-story/spec.md) | What the page must do, with every amendment. |
| [fact-check.md](specs/001-northwoods-drive-time-story/fact-check.md) | Every number and claim on the live page checked against the data and sources. |
| [a11y-check.md](specs/001-northwoods-drive-time-story/a11y-check.md) | Accessibility checks and each deploy's live check. |
| [ai-use.md](specs/001-northwoods-drive-time-story/ai-use.md) | How AI was used, step by step, and what Dave decided. |
| [rubric-self-score.md](specs/001-northwoods-drive-time-story/rubric-self-score.md) | Scores against the contest's judging guide. |

## Credits and terms

- The code and documentation in this repository are under the [MIT License](LICENSE). The license
  does not cover the third-party data the pipeline reads or the data derived from it.
- Road data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the
  Open Database License.
- Each data source keeps its own terms, listed in `data/interim/sources.csv`.
- Licenses of the libraries and font bundled into the page ship with it as
  [licenses.txt](https://dmlyons2.github.io/northwoods-drive-time/licenses.txt).
