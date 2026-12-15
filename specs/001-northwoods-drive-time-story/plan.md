# Implementation Plan: Northwoods memory clinic drive-time story

**Branch**: `001-northwoods-drive-time-story` (work is on `main`; no feature branch was created) | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-northwoods-drive-time-story/spec.md`

## Summary

Build a public, scroll-driven story that makes one finding land on the first screen: in Wisconsin's Northwoods, the nearest memory clinic in the state's network is close to two hours away. A Python pipeline turns public data (the WAI clinic list, 2020 census tract population centers and 65+ counts, and Valhalla drive times calibrated against Google Maps) into a small set of story data files. A static D3 and Scrollama page reads only those files and tells the story in three beats: the Crandon-area trip, the Madison comparison, and the statewide map. Decisions and alternatives are in [research.md](research.md).

## Technical Context

**Language/Version**: Python 3.12 (pipeline, run with `uv`), JavaScript ES2022 (page)

**Primary Dependencies**: Pipeline: Python standard library plus pytest; mapshaper (npm) to simplify shapes. Page: D3, Scrollama, GSAP core (motion, FR-032 to FR-038), Vite. Checks: Playwright and axe-core.

**Storage**: Files only. Raw downloads and API caches in `data/raw/` (ignored), derived tables in `data/interim/` (tracked), shipped story data in `site/public/data/` (tracked).

**Testing**: pytest for pipeline rules and build checks. Playwright with axe-core for the page. Manual keyboard, VoiceOver, reduced-motion, and 10-second tests.

**Target Platform**: Current desktop and mobile browsers (Safari, Chrome, Firefox, Edge), served as a static site on GitHub Pages.

**Project Type**: Data pipeline plus static single-page web story.

**Performance Goals**: First screen readable within 3 seconds on a typical home connection (SC-004). Scroll animation stays smooth on a recent phone.

**Constraints**: No login, no data download control, no third-party trackers or basemap tiles. Every shown number comes from the pipeline. WCAG 2.2 AA. Submission due 11:59 pm Wednesday, January 6, 2027.

**Scale/Scope**: About 1,500 Wisconsin census tracts, every Wisconsin city, village, and town for the finder, about 30 public clinics plus a few border candidates, about 20 check trips, one page with three beats and a finder step.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle or gate | How the plan meets it | Status |
|---|---|---|
| I. Accurate and Honest Data | Calibrated drive times with per-trip error reported (R2). Method note states clinic rule, origins, calibration, and limits (contract `page.md`). Tract shading by where people live, not empty land (R4). | Pass |
| II. Public, Licensed Data Only | Sources limited to Census (public domain), OSM (ODbL, attributed), WAI list, and cited border clinic pages (R10). Prevalence dropped to avoid an unconfirmed term (R6). Composite caregiver, no individual records (FR-008). | Pass with an open item: WAI list terms are not stated, so a task asks WAI to confirm before publishing. |
| III. One Clear Message | One headline, carried by the first screen (contract `page.md`). Interactivity and the three beats are written into spec 001, which satisfies the rule that added views need a spec amendment. "Find your town" was added by the 2026-12-14 spec amendment (User Story 5), after the headline and story, without changing the first screen. | Pass |
| IV. Accessible by Default | Reduced-motion and no-script paths, text equivalents, direct band labels, keyboard operation, axe-core and palette checks (R11). | Pass |
| V. Reproducible Pipeline | One build command from raw data to `site/public/data/`, cached raw responses with retrieval dates, build checks that fail on rule breaks (`quickstart.md`, contract `story-data.md`). Google Maps values are recorded checks, not published numbers. | Pass |
| Contest constraints | No-login public URL, no download control, AI-use statement, author credits, thumbnail from the live first screen, description of 250 words or fewer (FR-013, FR-014, FR-020, FR-021). | Pass |
| Workflow gates | Fact re-check before publishing and rubric self-score before submitting are in `quickstart.md` step 5. | Pass |

Post-design re-check (after Phase 1): no new violations. The data model and contracts keep tract-level values off the page and route every shown number through `story.json`. The 2026-12-14 amendment adds `places.json`, which ships rounded minutes per named place and no population (research R13).

## Project Structure

### Documentation (this feature)

```text
specs/001-northwoods-drive-time-story/
├── spec.md
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   ├── story-data.md    # Pipeline-to-page data contract
│   └── page.md          # Viewer-facing page contract
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2, from /speckit-tasks
```

### Source Code (repository root)

```text
pipeline/
├── pyproject.toml
├── pipeline/
│   ├── build.py             # Entry point: raw data to site/public/data
│   ├── clinics.py           # WAI parse, access rule, border clinics
│   ├── origins.py           # Tract population centers and 65+ counts
│   ├── routing.py           # Valhalla matrix and routes, with cache
│   ├── calibrate.py         # Check trips and calibration factor
│   ├── places.py            # Cities, villages, and towns for the finder
│   ├── story.py             # story.json, routes, sources.json, places.json
│   └── shapes.py            # Census boundaries to TopoJSON via mapshaper
└── tests/

site/
├── package.json
├── index.html
├── src/
│   ├── main.js              # Load story data, set up Scrollama
│   ├── beats.js             # Beat enter, progress, and end states
│   ├── map.js               # D3 map, route drawing, bands
│   ├── clock.js             # Drive-time clock
│   └── finder.js            # Find-your-town search and result
├── styles.css
├── public/data/             # Pipeline output (contract story-data.md)
└── tests/                   # Playwright and axe-core checks

data/
├── raw/                     # Ignored: downloads and API caches
└── interim/                 # Tracked: derived tables

explore/                     # Existing rough scripts, kept for history
```

**Structure Decision**: Two parts with one data contract between them. `pipeline/` owns every number and `site/` only draws what `site/public/data/` holds. The rough scripts in `explore/` stay as a record of the first check, and the pipeline reuses their logic rather than importing them.

## Complexity Tracking

No constitution violations to justify.
