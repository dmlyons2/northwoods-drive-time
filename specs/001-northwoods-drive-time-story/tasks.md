---

description: "Task list for the Northwoods memory clinic drive-time story"
---

# Tasks: Northwoods memory clinic drive-time story

**Input**: Design documents from `specs/001-northwoods-drive-time-story/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: The spec does not ask for test-first development. Test tasks are included only where the plan and quickstart name a check that proves a requirement: the pipeline build checks (contract `story-data.md`) and the page checks (contract `page.md`, quickstart steps 3 and 4).

**Organization**: Tasks are grouped by user story so each story can be built and checked on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on unfinished tasks)
- **[Story]**: The user story the task serves (US1 to US4)
- **Dave:** marks a task only Dave can do (an account, a message to someone, a judgment call)

## Path Conventions

Two parts per [plan.md](plan.md): `pipeline/` (Python, owns every number) and `site/` (static page, draws only `site/public/data/`). Derived tables go to `data/interim/` (tracked). Downloads and caches go to `data/raw/` (ignored).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project skeletons and the AI-use record

- [X] T001 Create the `uv` project in `pipeline/pyproject.toml` (Python 3.12, pytest as a dev dependency) with the package folder `pipeline/pipeline/__init__.py`
- [X] T002 [P] Create the Vite project in `site/package.json` with D3, Scrollama, Vite, mapshaper, Playwright, and `@axe-core/playwright`, plus `dev`, `build`, and `check` scripts, and a stub `site/index.html`
- [X] T003 [P] Add `site/node_modules/`, `site/dist/`, and `pipeline/.venv/` to `.gitignore`
- [X] T004 [P] Create `pipeline/pipeline/config.py` with the data paths, the Valhalla base URL, the matrix batch size (about 20 origins per request, research R1), a generic User-Agent, and the band cut points for `data-model.md` Trip.band
- [X] T005 [P] Start the AI-use log in `specs/001-northwoods-drive-time-story/ai-use.md` (constitution Contest Constraints), with entries back to the idea-shaping session, and keep adding to it as work goes on

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The pipeline that produces `story.json` and the map files, and the page shell that loads them. Every user story reads these.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Inputs that need Dave or a browser

- [X] T006 Dave: get a free Census API key and export `CENSUS_API_KEY`, or say to use the bulk DHC fallback (research R5). Record which in `pipeline/README.md`
- [X] T007 [P] Search by hand for memory clinics within about 2 hours of the Wisconsin border in Michigan's Upper Peninsula and northeastern Minnesota, starting with Iron Mountain, Ironwood, and Duluth. Record each candidate in `data/interim/border_clinics.csv` with `data-model.md` Clinic.source_url, Clinic.access, Clinic.state, and address (research R3)
- [X] T008 [P] Check about 20 trips by hand in Google Maps, covering `data-model.md` Check trip.setting values rural, small_city, and urban. Include the Forest County origin to Prevea Health Clinic in Green Bay and a Madison origin to its nearest public clinic. Record `data-model.md` Check trip.label, Check trip.geoid, Check trip.clinic_id, Check trip.reference_minutes, Check trip.reference_service, and Check trip.checked in `data/interim/check_trips.csv`, carrying forward the 8 trips in `data/interim/validation_results.csv` (research R2)

### Pipeline

- [X] T009 [P] Implement `pipeline/pipeline/clinics.py`: read `data/interim/wai_clinics_geocoded.csv` and `data/interim/border_clinics.csv`, merge duplicate sites (Marshfield), and set `data-model.md` Clinic.clinic_id, Clinic.name, Clinic.street, Clinic.city, Clinic.zip, Clinic.lat, Clinic.lon, Clinic.network, Clinic.access (the 4 VA clinics are restricted), Clinic.included (FR-006), Clinic.state, Clinic.source_url, Clinic.retrieved, and Clinic.geocode_source. Geocode border clinics. Write `data/interim/clinics.csv`
- [X] T010 [P] Implement `pipeline/pipeline/origins.py`: read `data/raw/census_cenpop/CenPop2020_Mean_TR55.txt` and set `data-model.md` Origin.geoid, Origin.county_fips, Origin.county_name, Origin.lat, Origin.lon, and Origin.pop_total. Fetch DHC table P12 for Origin.pop_65plus through the Census API, or the bulk files when no key is set, caching to `data/raw/census_dhc/`. Write `data/interim/origins.csv`. The cached `p12_65plus_bg55.json` is empty, so it must not be reused
- [X] T011 Implement `pipeline/pipeline/routing.py`: Valhalla `/sources_to_targets` in batches of origins against all included clinics, and `/route` with shape for named trips. Cache each request and response under `data/raw/valhalla/` with a retrieval date. Set `data-model.md` Trip.unroutable when an origin cannot snap to a road (depends on T009, T010)
- [X] T012 Implement `pipeline/pipeline/calibrate.py`: get the Valhalla time for each check trip in `data/interim/check_trips.csv` (`data-model.md` Check trip.valhalla_minutes), compute the median ratio, and write `data/interim/calibration.json` with the factor and trip count (depends on T008, T011)
- [X] T013 Add nearest-clinic selection to `pipeline/pipeline/routing.py`: for each origin, set `data-model.md` Trip.geoid, Trip.clinic_id, Trip.raw_minutes, Trip.minutes (calibrated), Trip.band, Trip.runner_up_clinic_id, Trip.runner_up_minutes, and Trip.border_closer (FR-007). Write `data/interim/trips.csv` (depends on T012)
- [X] T014 [P] Create `data/interim/sources.csv` with one row per source in research R10, filling `data-model.md` Source record.name, Source record.publisher, Source record.vintage, Source record.url, Source record.retrieved, Source record.terms, and Source record.page_obligation. Leave the WAI `terms` as "pending confirmation" until T042 resolves it
- [X] T015 [P] Implement `pipeline/pipeline/shapes.py`: download the 2020 Census cartographic boundary files for Wisconsin tracts, counties, and state, plus primary roads, into `data/raw/census_shapes/`, and simplify them with mapshaper. Write `site/public/data/tracts.topojson` carrying only `data-model.md` Trip.band per tract, and `site/public/data/context.topojson` with clinic points where `data-model.md` Clinic.included is true (depends on T013)
- [X] T016 Implement `pipeline/pipeline/story.py`: apply the `data-model.md` Northwoods rule (drop a county with Trip.border_closer set or a calibrated time under 90 minutes), build the `data-model.md` Story trip records for beats one and two with Story trip.beat, Story trip.origin_label, Story trip.geoid, Story trip.clinic_id, Story trip.minutes, and a simplified Story trip.route, and write `story.json`, `route-beat1.geojson`, `route-beat2.geojson`, and `sources.json` to `site/public/data/` per `contracts/story-data.md` (depends on T013, T014)
- [X] T017 Implement `pipeline/pipeline/build.py` as the single entry point from raw data to `site/public/data/`, and make it fail with the rule name when any build check in `contracts/story-data.md` is false (depends on T009 to T016)
- [X] T018 [P] Write `pipeline/tests/test_build_checks.py` covering the four contract build checks: every story trip passes SC-002 against `check_trips.csv`, no restricted clinic is shipped or used as a destination, no Northwoods county has `border_closer` set, and every source has non-empty `terms`. Add a check that no shipped file carries tract-level minutes or population (research R8)

### Page shell

- [X] T019 Build the page shell in `site/index.html` and `site/src/main.js`: semantic sections for the first screen, the scroll story with three step elements, method, sources, and credits. Load `story.json` and `sources.json` and fail visibly if they are missing (depends on T017)
- [X] T020 [P] Set base typography, spacing, and color tokens in `site/styles.css`, including a 4-step sequential palette for the bands (checked in T036)

**Checkpoint**: `uv run --project pipeline python -I -m pipeline.build` writes every file in `contracts/story-data.md` with all build checks passing, and the page shell loads them.

---

## Phase 3: User Story 1 - Get the headline from the first screen (Priority: P1) 🎯 MVP

**Goal**: A first-time viewer gets the Northwoods finding within about 10 seconds, before scrolling.

**Independent Test**: Show only the first screen to someone who has not seen it, hide it after 10 seconds, and ask for the finding (spec Story 1).

- [X] T021 [P] [US1] Implement the drive-time clock in `site/src/clock.js`: show minutes as hours and minutes, accept a progress value from 0 to 1, and render the beat-one `minutes` from `story.json` at full progress
- [X] T022 [P] [US1] Implement the Wisconsin locator in `site/src/map.js`: draw the state and county lines from `context.topojson` and mark the counties in `story.json` `northwoods_counties`
- [X] T023 [US1] Lay out the first screen in `site/index.html` and `site/styles.css`: the headline as the page's main heading, the clock at its final value, and the locator, all inside the viewport at 1366 by 768 and 390 by 844 (FR-001, FR-019) (depends on T021, T022)
- [X] T024 [US1] Write `site/tests/first-screen.spec.js` with Playwright: at both viewports, assert that the headline, clock, and locator are inside the viewport with no scrolling (contract `page.md`, First screen)

**Checkpoint**: The first screen alone delivers the headline. This is the smallest piece worth deploying.

---

## Phase 4: User Story 2 - Feel the trip through the guided story (Priority: P2)

**Goal**: Three scroll beats: the Crandon-area trip with route and clock in step, the Madison comparison, and the statewide map.

**Independent Test**: Scroll top to bottom and back, and confirm each beat's end state matches `story.json` (spec Story 2).

- [X] T025 [US2] Dave: write or approve the beat copy and the composite caregiver's name in `site/index.html` step elements, including the visible composite label from `story.json` `caregiver_label` (FR-008). No recommendations or need rankings (FR-009)
- [X] T026 [US2] Set up Scrollama in `site/src/beats.js` with step enter, exit, and progress handlers and a resize handler. Render each beat from its own state, not from the previous beat, so scrolling back restores it (spec Story 2, scenario 4)
- [X] T027 [US2] Add beat one to `site/src/map.js` and `site/src/beats.js`: draw `route-beat1.geojson` progressively with scroll progress and advance the clock from `site/src/clock.js` in step, ending at the published minutes (FR-003) (depends on T026)
- [X] T028 [US2] Add beat two to `site/src/map.js` and `site/src/beats.js`: draw `route-beat2.geojson` and show the Madison and Crandon-area times so both read at once (FR-004) (depends on T027)
- [X] T029 [US2] Add beat three to `site/src/map.js`: shade `tracts.topojson` by band with direct band labels, mark included clinics, show a legend, restate the headline, and annotate the 65-and-older count in the 90-minute-or-more band from `story.json` (FR-005) (depends on T026)
- [X] T030 [US2] Write `site/tests/beats.spec.js` with Playwright: scroll through all beats, assert each end state, then scroll back and assert beats one and two re-render correctly

**Checkpoint**: The full story works by scrolling, on phone and laptop.

---

## Phase 5: User Story 3 - Experience the story without animation or sight (Priority: P3)

**Goal**: Keyboard, screen reader, and reduced-motion users get every beat's finding and number.

**Independent Test**: Complete the story by keyboard only, with VoiceOver, and with reduced motion on (spec Story 3).

- [X] T031 [US3] Add the reduced-motion path to `site/src/beats.js`: when `prefers-reduced-motion: reduce` is set, show each beat's end state on entry with no animation (FR-015)
- [X] T032 [P] [US3] Write `site/scripts/render-static.js` to capture each beat's end state as an image in `site/public/img/`, and add a no-script fallback in `site/index.html` that shows those images with their text (contract `page.md`, Reduced motion and no-script)
- [X] T033 [P] [US3] Add per-beat text equivalents and map alt text from `story.json` `alt_text` in `site/index.html` and `site/src/main.js` (FR-016)
- [X] T034 [US3] Make every step and link keyboard reachable with visible focus, and add a skip link to the method and sources, in `site/index.html` and `site/styles.css` (FR-018)
- [X] T035 [US3] Write `site/tests/a11y.spec.js` with Playwright and axe-core: no WCAG 2.2 AA violations, and with reduced motion emulated, beats show end states with no animation
- [X] T036 [P] [US3] Write `site/scripts/check-palette.js` to check band and text colors for WCAG 2.2 AA contrast and for distinguishability under common color-vision deficiencies, and wire it into `npm run check` (FR-017)
- [X] T037 [US3] Run the manual keyboard, VoiceOver, and reduced-motion passes from quickstart step 3 and record results in `specs/001-northwoods-drive-time-story/a11y-check.md`. Dave ran the VoiceOver pass on 2026-12-30, with two fixes (162a2bb, e27ef0c); the keyboard and reduced-motion passes were scripted

**Checkpoint**: Every beat's finding is reachable without sight, without a mouse, and without motion.

---

## Phase 6: User Story 4 - Check the method and sources (Priority: P4)

**Goal**: A judge can find every source, the method, its calibration, and its limits on the page.

**Independent Test**: Ask someone unfamiliar with the project to find the clinic list source, the population data year, and how drive time was calculated (spec Story 4).

- [X] T038 [US4] Write the method note in `site/index.html`: the clinic rule (public clinics only, VA excluded, border check), trip origins, Valhalla with OpenStreetMap, the calibration factor and per-trip error, the Northwoods county list, unroutable origins, typical-conditions timing, and the composite caregiver. Fill numbers from `story.json`, not by hand (FR-011)
- [X] T039 [P] [US4] Render the sources list and the "© OpenStreetMap contributors" attribution from `sources.json` in `site/src/main.js` (FR-011, research R10)
- [X] T040 [P] [US4] Add the AI-use statement, drawn from `specs/001-northwoods-drive-time-story/ai-use.md`, and the author credits to `site/index.html`. Dave: confirm who is credited (FR-013, FR-014). Dave confirmed the credit on 2026-12-15: "Made by Dave Lyons, UW-Madison."
- [X] T041 [US4] Write `site/tests/method.spec.js` with Playwright: every `sources.json` entry is listed with a working link, the method note shows the calibration factor and the Northwoods counties, and the page has no download control (FR-020)
- [ ] T042 [US4] Dave: email WAI to confirm the clinic list may be cited in a public visualization, and ask about the Rhinelander clinic. Record the answer in the WAI row's `terms` in `data/interim/sources.csv` (research R10, constitution Principle II)

**Checkpoint**: Sources, method, limits, AI use, and credits are all on the page.

---

## Phase 8: User Story 5 - Find your own town (Priority: P5)

Added by the 2026-12-14 spec amendment. Built before Phase 7's remaining tasks so the deployed page, fact check, and rubric score include it.

**Goal**: A viewer types a Wisconsin city, village, or town and sees its drive time, clinic, and place on the statewide map.

**Independent Test**: Search five places, including a Northwoods town, a small city, Madison, and a shared town name, and confirm each result matches `places.json` (spec Story 5).

- [X] T053 [US5] Implement `pipeline/pipeline/places.py`: download the Census 2020 county subdivision gazetteer through `net.cached_get`, keep Wisconsin rows with land area, and write `data/interim/places.csv` with `data-model.md` Place.geoid, Place.name, Place.kind, Place.county_name, Place.lat, and Place.lon. Add the gazetteer to `data/interim/sources.csv` (research R13)
- [X] T054 [US5] Route every place in `pipeline/pipeline/build.py` with the existing `routing.raw_nearest` and `routing.nearest_trips`, the same included clinics, and the same calibration factor, and write `data/interim/place_trips.csv` per `data-model.md` Place trip
- [X] T055 [P] [US5] Add pytest tests in `pipeline/tests/test_places.py`: kind parsed from the name, rows with no land area dropped, county parts kept as separate rows, and every routed place has a band matching its minutes
- [X] T056 [US5] Write `site/public/data/places.json` in `pipeline/pipeline/story.py` per contract `story-data.md`, add its build check to `pipeline/pipeline/build.py`, and add the unroutable place count and the internal-point note to the method note in `site/src/copy.js`
- [X] T057 [US5] Check 5 places in Google Maps (a Northwoods town, a small city, Madison, a shared town name, and a far-west place) and record them in `data/interim/place_checks.csv`, kept apart from `check_trips.csv` so they test the calibration instead of changing it. Add a build check that each is within the SC-002 tolerance (SC-008)
- [X] T058 [US5] Add the finder step to `site/index.html` and write `site/src/finder.js`: a labeled search box, matches with county as a keyboard-operable list, a result sentence in a live region, and no network request or address change from typing (FR-023 to FR-026, contract `page.md`)
- [X] T059 [US5] Extend `site/src/map.js` and `site/src/beats.js` so the finder step shows the statewide map with the chosen place and its clinic marked and the map clock set to the place's minutes, and load `places.json` after the map files in `site/src/main.js` (FR-027)
- [X] T060 [P] [US5] Write `site/tests/finder.spec.js` with Playwright: a shared name lists every county, a pick shows the sentence with minutes from `places.json`, the whole flow works by keyboard, no request or URL carries the typed text, a non-match shows the suggestion, and axe-core passes with results open. Re-run `npm run load-time` to confirm the first screen is unchanged

**Checkpoint**: A viewer can find their own place and compare it with the Northwoods trip, without a mouse, and the first screen is no slower.

---

## Phase 9: Restyle, direction C "Road sign"

Added by the 2026-12-14 spec amendment for direction C. The design spec is `design/design-handoff.md`, with pictures in `design/renders/`. Work is on branch `001-road-sign-restyle`. The restyle changes how the page looks, not its data, pipeline, story order, or approved copy (handoff section 6).

**Goal**: The page carries direction C's palette, type, guide signs, and maps, with every existing check still passing.

**Independent Test**: Compare each section at 1366 by 768 and 390 by 844 with its render in `design/renders/`, then run `npm run check` and the keyboard, reduced-motion, and load-time checks.

- [X] T061 [P] Self-host the Overpass font (weights 400, 600, 700, 800; Dave approved installing `@fontsource/overpass` on 2026-12-14) through `site/package.json` and `site/src/main.js`, so the page makes no third-party request (contract `page.md`, handoff section 3)
- [X] T062 Replace the color roles in `site/styles.css` with the handoff section 2 palette, and update `site/scripts/check-palette.js` to test the new band ramp and text pairs. Dave decided on 2026-12-14: keep `#DCE6E1` on cream and record in the check why the 2:1 light-band test does not apply, and draw tracts with no band in cream with a fine pine hatch, because `--surface-2` is 1.01:1 against the lightest band
- [X] T063 Set the type scale and `font-variant-numeric: tabular-nums` on every drive time in `site/styles.css` (handoff section 3)
- [X] T064 Write `site/src/sign.js`, a guide sign built as real text in reading order with only the arrow and divider `aria-hidden`, and move the time formatting helpers out of `site/src/clock.js` so `copy.js`, `finder.js`, and `map.js` keep working (handoff section 4)
- [X] T065 Replace the first-screen clock with the guide sign in `site/index.html` and `site/src/main.js`, and lay out the first screen for desktop and phone with the restyled locator (FR-001, FR-019, handoff section 5.1)
- [X] T066 Replace the map clock with the "On the road" counter in `site/src/beats.js` and `site/index.html`: it counts in step with the route, shows the final value with reduced motion, and keeps the keyboard autoplay from T037 (FR-003, FR-015, handoff section 5.2) The counter shows on the drive and Madison steps and hides on the statewide map and the finder, which carry their times on signs.
- [X] T067 Restyle the route map in `site/src/map.js` (counties, Northwoods fill, roads, endpoints, sign-chip labels), and add the beat-two comparison sign to the text column (handoff section 5.2)
- [X] T068 Restyle the statewide map in `site/src/map.js` (band ramp, strokes, clinic dots, sign-chip labels), add the stat sign built from `story.json` `pop65_ge90`, and restyle the legend (FR-005, FR-009, handoff section 5.3) The legend moved from the map into the step text, under the stat sign, as in `renders/C-state.png`.
- [X] T069 Restyle the finder in `site/src/finder.js` and `site/styles.css`: the field, a result sign, the comparison line, and the dimmed map with the place chip. Keep the combobox markup and the live-region sentence (FR-023 to FR-026, handoff section 5.4)
- [X] T070 [P] Restyle the method section in `site/index.html` and `site/styles.css`: the sign head, two columns, and the sources list (handoff section 5.5)
- [X] T071 Add the new strings in handoff section 7 to `site/src/copy.js`, building every city, time, and county from `story.json` or `places.json` (constitution Principle V). Dave approved all of section 7 on 2026-12-14, including the shortened dek and the phone sign line "from near Crandon, Forest County"
- [X] T072 Update `site/tests/first-screen.spec.js`, `beats.spec.js`, `a11y.spec.js`, `finder.spec.js`, and `site/scripts/load-time.js` from the clock to the sign and counter, then run `npm run check`
- [X] T073 Regenerate `site/public/thumbnail.png` and `site/public/img/beat-*.png` with `site/scripts/render-static.js`, check the thumbnail sign at gallery size, and re-run the keyboard, reduced-motion, and load-time checks into `specs/001-northwoods-drive-time-story/a11y-check.md` (FR-021, SC-004, handoff section 6) The beat 3 picture is now the whole viewport, so the no-script fallback keeps the legend and stat sign. Results in `a11y-check.md`, section "Recheck after the road sign restyle".
- [X] T074 [P] Add the handoff section 8 row to `specs/001-northwoods-drive-time-story/ai-use.md` and change its header to name both tools
- [X] T075 Re-score the page in `specs/001-northwoods-drive-time-story/rubric-self-score.md` after the restyle (FR-022)
- [X] T076 Fix the method note on tracts with no residents (Dave asked 2026-12-14). It says 16 census tracts with no residents are "shown without a band", but only 2 of them are drawn (with the hatch). The other 14 are water only and are not in the Census cartographic boundary file, so they are not drawn at all. Found 2026-12-14 while checking the hatch: `data/interim/origins.csv` has 16 tracts with no residents, and `site/public/data/tracts.topojson` has 2 tracts with band `none`. Fixed: all 16 are water. The 2 drawn are Dane County tracts with no land area; the 14 not drawn have Census water tract codes ending 990000. `pipeline/pipeline/shapes.py` writes `data/interim/drawn_tracts.csv`, `story.json` gains `no_population_drawn`, build check 9 confirms each drawn one has no land, and `site/src/copy.js` states both counts
- [X] T077 Fix the phone finder so the map shows (Dave asked 2026-12-14): on screens 760 px and narrower, the finder card sits at the bottom of its step, a pick scrolls the card's bottom edge to the bottom of the screen with focus left in the field, the heading and intro become visually hidden after a pick, the result sign is more compact, and `site/src/map.js` fits the state and its labels into the space above the card. Contract `page.md` updated; covered by "on a phone the picked place and its clinic stay above the finder card" in `site/tests/finder.spec.js`

**Checkpoint**: Every section matches its render, and every existing check passes.

---

## Phase 10: Consistency and depth (FR-028 to FR-031)

Dave chose tiers 1 to 3 of the score-lift plan on 2026-12-14, after an independent score of 31 of 40.

- [X] T078 (Superseded by T086 on 2026-12-15.) Finder border note (FR-029): `pipeline/pipeline/routing.py` keeps the closer border clinic and its calibrated minutes in `trips.csv` and `place_trips.csv`; `pipeline/pipeline/story.py` writes `border_clinics` and a per-place `border` pair to `places.json`; `site/src/finder.js` and `site/src/main.js` show the note; build check 10 confirms every flagged place carries it. 36 places get the note. Covered by "a border place names the closer clinic across the state line" in `site/tests/finder.spec.js`
- [X] T079 Clinic rule wording (FR-028) in `pipeline/pipeline/story.py` (headline), `site/index.html`, and `site/src/copy.js` (dek, legend, finder intro), plus the beat three border caveat from `story.json` `border_closer` (caveat replaced by the network note in T086)
- [X] T080 Map polish: chip parts set apart by a middle dot with fixed gaps, and the finder map keeps its full colors, in `site/src/map.js` and `site/styles.css`
- [X] T081 Compact band key inside the statewide map, and beat two's phone card spread so both routes show, in `site/src/map.js` and `site/styles.css`
- [X] T082 Insight figures (FR-030, FR-031) from `pipeline/pipeline/story.py`: `band_pop65`, `share65_within_60`, `older_share_ge90`, `older_share_state`, the two medians, `leaders_share_ge90`, and `round_trip_minutes`; legend bars and counts, and the new sentences in `site/src/copy.js`; build check 10 (11 before T086) ties the legend to the stat sign. WAI "When to seek help" page added to `data/interim/sources.csv`
- [X] T083 (Superseded by T086 on 2026-12-15.) Hand-check Michigan clinics near Florence and Iron counties (research R3). Iron Mountain, Kingsford, Iron River, and Menominee: none qualify. Escanaba and Ironwood: one candidate each on weaker evidence than the existing rows; not added, pending Dave (T084)
- [X] T084 **Dave:** decided on 2026-12-15 to use public data only, then, after the evidence in research R3, to count only network clinics everywhere (T086)
- [X] T085 **Dave:** review the changed copy (T079, T082, T086), which updates text approved under T025. Grew to cover every change through T112 and the credits lines; Dave reviewed `copy-review.md` and approved every item as is on 2026-12-15
- [X] T086 Network-only clinic rule (FR-007, FR-028, FR-029): headline "the nearest memory clinic in the state's network" in `pipeline/pipeline/story.py` and `site/index.html`; Northwoods rule no longer drops a county for a border clinic, so Florence rejoins; per-place border note, its data, and build check removed; method note and beat three note name general neurology clinics that are not counted, and the finder intro says one may be closer, with Aspirus pages added to `data/interim/sources.csv`; fallback images and thumbnail regenerated. Trip data and `places.json` are identical to main
- [X] T087 Remove the "Water, no residents" row from the statewide legend (Dave asked 2026-12-15): the two drawn water tracts are Lakes Mendota and Monona, about 11 by 10 and 7 by 6 pixels on a 1422 px wide screen and under the Madison markers, so no reader can match the swatch. The map keeps the hatch and the method note keeps the T076 wording. Change in `site/src/main.js` and `site/styles.css`; `site/tests/beats.spec.js` now expects no hatch swatch

## Phase 11: Motion and interaction with GSAP (FR-032 to FR-038)

Dave chose changes 1 to 6 of 7 on 2026-12-15. GSAP 3.15 is used under its Standard No-Charge License (read 2026-12-15: free on any website, no attribution required).

- [X] T088 Load GSAP after the first screen: `site/src/motion.js` imports gsap on demand, and every animation goes through a reduced-motion check that jumps to the end state (FR-038). Built with GSAP core only; ScrollTrigger, DrawSVGPlugin, and Flip were not needed (research.md R7)
- [X] T089 [US2] Route timing (FR-032): `pipeline/pipeline/routing.py` requests the two story routes with maneuvers, and `pipeline/pipeline/story.py` writes a time fraction per route point in `route-beat1.geojson` and `route-beat2.geojson`; build check that the fractions rise from 0 to 1
- [X] T090 [US2] Beat one drive (FR-032): scroll progress smoothed by a short eased tween, marker placed by drive time, half-hour marks that appear as passed, in `site/src/beats.js` and `site/src/map.js`
- [X] T091 [US2] Beat two race (FR-033) in `site/src/map.js` and `site/src/beats.js`
- [X] T092 [US2] Zoom out from beat one to beat two, and the band-by-band fill at beat three (FR-034), in `site/src/map.js`
- [X] T093 [US2] Counter entrance, counter to stat sign with count-up, and the finder sign rising from the field (FR-035), in `site/src/main.js`, `site/src/beats.js`, and `site/styles.css`
- [X] T094 [US2] Legend bars grow and counts count up when in view (FR-036), in `site/src/main.js`
- [X] T095 [US5] Finder zoom, dashed straight line with its label, and the rolling minutes (FR-037), in `site/src/map.js` and `site/src/main.js`
- [X] T096 Recheck: `npm run check` at both viewports, reduced motion, keyboard autoplay, `npm run load-time`, and screenshots; update `contracts/page.md` and `a11y-check.md`
- [X] T097 [US2] Counter exit at beat three (FR-035, amended): the counter shrinks onto the map's "Northwoods" label while the bands fill and fades as the label appears, in place of flying to the stat sign, in `site/src/main.js`, `site/src/beats.js`, and `site/src/map.js`. Dave found the flight to the lower left confusing

## Phase 12: Wayfinding between steps (FR-039 to FR-042)

- [X] T098 [US2] The race follows the scroll (FR-033, FR-039): `site/src/beats.js` treats the drive and the race as scroll-played steps with keyboard play; the zoom out drops to 0.6 s and the band fill to about 1.4 s, in `site/src/map.js`
- [X] T099 [US2] Mark the active step and switch at mid-screen (FR-041): trigger at 50% in `site/src/beats.js`; steps sized to their text with the gap split above and below, the red rule, and the faded gray (#646e69, 4.6 to 1 on the page ground) in `site/styles.css`
- [X] T100 [US2] Shorter drive and its status line (FR-040): the drive step drops from 160svh to 105svh, and `#drive-cue` reads "On the way to Green Bay" then "Arrived in Green Bay. Keep scrolling." from `site/src/copy.js`
- [X] T101 [US2] Progress marker (FR-042): `site/src/progress.js`, `#progress` in `site/index.html`, styles for wide screens and a compact phone form
- [X] T102 Recheck: `npm run check`, the new wayfinding test in `site/tests/beats.spec.js`, the step handoff measurements, `npm run load-time`, static images, and screenshots; record in `a11y-check.md`

## Phase 13: Layout that adapts to any window (FR-043)

- [X] T103 [US1] Adaptive layout (FR-043): text column at most 40% of the width and the map SVG allowed to shrink, in `site/styles.css`; the first screen stacks between 761 and 900 px wide; the progress marker and the legend size themselves to their own width with container queries; `fitFirstScreen()` in `site/src/main.js` measures the first screen on load, after the font loads, and on resize, and sets `--fit`; `site/src/map.js` measures the marker, counter, and band key on every render, insets the drawing below a marker across the top, and moves labels clear of them and of each other
- [X] T105 [US1] Stat sign as one paragraph: the number and its sentence share one `<p>` in `site/src/sign.js` so a screen reader reads them together, after an automated scan flagged the lone large number as a paragraph styled as a heading; layout unchanged in `site/styles.css`; asserted in `site/tests/a11y.spec.js`
- [X] T113 [US3] The map as text (FR-048): `pipeline/pipeline/story.py` adds `counties` to `story.json`, `pipeline/pipeline/build.py` checks that the table sums to the legend and the stat sign, and `site/index.html`, `site/src/main.js`, `site/src/copy.js`, and `site/styles.css` add a county table and a clinic list in closed sections after the sources, opened by a link in the state step. Tested in `site/tests/method.spec.js`. A CSV of finder places was dropped because FR-020 forbids downloads.
- [X] T114 [US3] Text resize and spacing (WCAG 2.2 1.4.4, 1.4.12): a test in `site/tests/layout.spec.js` doubles the text size and applies WCAG text spacing. It found the progress marker running 124 px off a laptop screen, because its container queries used pixels; `site/styles.css` now sets them in rem, so larger text switches to the compact marker.
- [X] T115 [US3] Band contrast against UW-Madison's 3:1 guidance for chart marks: recorded in `a11y-check.md` (no page change).
- [X] T112 [US3] Phone map panel and label fixes from the T050 score (FR-047): `site/styles.css` puts the phone map in a top panel (56% of the screen) that the trip, Madison, and state cards slide under, with the finder card above it; `site/src/beats.js` starts phone steps at 80% down the screen; `site/src/copy.js` reads "Nearest network memory clinic" on the signs and "network memory clinic" on the stat sign; `site/src/map.js` reads "so far" on mid-race chips and labels bands "30 to under 60 minutes" (legend) and "30–59" (map key, in the whole minutes the page shows); the eyebrow wraps balanced. `npm run check` 36 passed and 2 skipped, after `site/tests/beats.spec.js` learned the phone trigger line; load time 4 of 4 pass; static images re-rendered
- [X] T111 [US1] Copy fixes from the live fact check (T049) in `site/src/copy.js` and alt text in `pipeline/pipeline/story.py`: the Northwoods rule names the four counties as chosen, not as every county that meets the test (Langlade also does, at 91.1 minutes); "29%" is attached to the band's tracts; VA eligibility, the "only list we found", and a sourced first-screen dek; plus a plain-language pass. Recorded in `fact-check.md`. Strict build, 18 pipeline tests, `npm run check` 36 passed and 2 skipped, static images re-rendered, load time 4 of 4 pass
- [X] T110 [US3] One pop-up at a time on the map: the map's text alternative moves from an SVG `<title>`, which browsers also show as a hover tooltip over the clinic pop-up, to a `<desc>`; the locator takes its name from `aria-label` for the same reason (`site/index.html`). The map stays hidden from screen readers, which read each step's hidden description; the locator keeps its accessible name (checked in Chrome's accessibility tree). `npm run check` passed 36, 2 skipped
- [X] T107 [US5] Finder road routes (FR-045): `pipeline/pipeline/place_routes.py` routes each of the 1,909 places to its clinic with Valhalla (cached), simplifies to about 80 m, and writes `site/public/data/routes/<n>.json`; build check 12 in `pipeline/pipeline/build.py`; `site/src/main.js` fetches the route on a pick and checks it names the place, `site/src/map.js` frames and draws it in at the drive's pace, falling back to the labeled straight line; tests in `site/tests/finder.spec.js`
- [X] T108 [US5] Road-class fix (FR-046): starts carry `search_filter.min_road_class: residential` in `pipeline/pipeline/routing.py`; finder minutes are their road route's own time; `calibrate.refresh_place_checks()` recomputes the place hand checks, with Ackley added (Google Maps, 78 min); the method note names checks outside SC-002 (`story.json` `places.check_misses`); build checks for the beat-three leaders (population only) and SC-008 (at least 5 pass) follow what the page and spec claim; the route-start limit is 10 km, with a dashed connector on the map. Recheck: strict build, 18 pipeline tests, `npm run check`, 17-size sweep, load time, static images
- [X] T109 [US4] Library credits: name D3, TopoJSON, Scrollama, GSAP, and Overpass in the credits in `site/index.html`, linked to `licenses.txt`, which Vite's `build.license` writes from the bundled dependencies; keep legal comments in the bundle so GSAP's notice ships, per its Standard "No Charge" license, Section III.3 (`site/vite.config.js`); asserted in `site/tests/a11y.spec.js`. T040 stays open for Dave to confirm the author credit
- [X] T106 [US1] Sign posts (FR-044): `::before` and `::after` posts on `.sign` in `site/styles.css`, two on the large sign and one on `.sign--small`, each a gradient from pine to clear, with a bottom margin of the post's height; shorter on phones. Recheck: the 17-size sweep, `npm run check`, load time, static images and thumbnail regenerated
- [X] T104 Recheck: the 17-size layout sweep, the new `site/tests/layout.spec.js` (10 sizes), `npm run check`, `npm run load-time`, static images; record in `a11y-check.md`

## Phase 7: Polish & Submission

**Purpose**: Checks and steps that span stories and lead to submission

- [X] T043 [P] Write `site/scripts/thumbnail.js` to render the first screen to `site/dist/thumbnail.png`, then check that the headline is legible at gallery thumbnail size (FR-021, research R12). Done by `site/scripts/render-static.js`, which writes `site/public/thumbnail.png`; result in `a11y-check.md`
- [X] T044 [P] Check that the first screen is readable within 3 seconds on a throttled connection for both viewports, and record the result in `specs/001-northwoods-drive-time-story/a11y-check.md` (SC-004)
- [ ] T045 Dave: run the 10-second test with 5 people who have not seen the piece and record answers in `specs/001-northwoods-drive-time-story/ten-second-test.md` (SC-001). **Not run:** Dave decided on 2026-12-15 not to run it, so SC-001 is unverified; left unchecked on purpose
- [X] T046 Confirm T042 has an answer. If WAI declines or does not reply, decide with Dave whether to proceed on the public-facts basis and record the decision in `data/interim/sources.csv`. Decided 2026-12-14: WAI has not replied, and Dave chose to publish on the public-facts basis before the first deploy; recorded in the WAI row of `data/interim/sources.csv`. T042 stays open for the reply
- [X] T047 Dave: confirm the GitHub account and public repository, then add `.github/workflows/pages.yml` to build `site/` and deploy to GitHub Pages (research R9). The first deploy waits for Dave's go-ahead. Done 2026-12-14: Dave confirmed account `dmlyons2` and repository `northwoods-drive-time` and gave the go-ahead; the repository is public and the page is at https://dmlyons2.github.io/northwoods-drive-time/
- [X] T048 Open the deployed URL in a private window and confirm no login, no download control, and a working first screen. Record in `specs/001-northwoods-drive-time-story/a11y-check.md` (FR-020). Done 2026-12-14 in a fresh browser context; results, a favicon fix, and live load times are in `a11y-check.md`, section "Deployed page"
- [X] T049 Re-check every number and claim on the live page against `data/interim/` and the cited sources, and record each in `specs/001-northwoods-drive-time-story/fact-check.md` (SC-006, constitution workflow gate)
- [X] T050 Self-score the four BTAA rubric categories and record the scores and weakest area in `specs/001-northwoods-drive-time-story/rubric-self-score.md` (FR-022)
- [ ] T051 Draft the submission title and a description of 250 words or fewer in `specs/001-northwoods-drive-time-story/submission.md`, then Dave submits the Google Form with the thumbnail and URL before 11:59 pm Wednesday, January 6, 2027 (FR-021, SC-007)
- [X] T052 Run every step in `specs/001-northwoods-drive-time-story/quickstart.md` from a clean clone and fix anything that fails. Run 2026-12-16 from a fresh clone of the public repo at fa5edaf, with Node 26.15 and uv 0.13.15. Step 1 failed as written: the pipeline needs `site/node_modules` (mapshaper), so `npm --prefix site ci` now comes first. The data step used a copy of the local `data/raw/` cache instead of a cold fetch (264 MB plus several hours on the public Valhalla server); the strict rebuild matched every committed file except the build date. Pipeline tests 18 passed; the dev server served the page; `npm run check` 40 passed, 2 skipped; load time 4 of 4 passed; the live URL returned 200 with no login or download. Also fixed in the quickstart: Node 22 and Chrome, `npm ci`, `--strict`, the load-time step, and where the thumbnail comes from (`render-static.js`, not `npm run check`). Not fixed: the one tract with no route (5502928950) is not cached, so each build sends that one request again. Manual rows of step 3 are covered by the Playwright tests, except VoiceOver (T037, Dave).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup. Blocks every user story, because every story reads `story.json`.
- **User stories (Phases 3 to 6)**: All depend on Foundational. US2 builds on the clock and map modules from US1. US3 and US4 can run alongside US2.
- **Polish (Phase 7)**: Depends on US1 and US2 at minimum. Submission (T051) depends on everything before it.

### Critical path

T001 → T009, T010 → T011 → T012 (which also needs the hand checks in T008) → T013 → T016 → T017 → T019 → T021 to T023 → T026 to T029 → T047 → T049 → T051

The hand-checked trips (T008) sit on the critical path because calibration (T012) needs them. Start T007 and T008 on day one.

### User Story Dependencies

- **US1 (P1)**: After Foundational. No dependency on other stories.
- **US2 (P2)**: After Foundational. Reuses `clock.js` (T021) and `map.js` (T022) from US1.
- **US3 (P3)**: After Foundational. Its tasks touch beats from US2, so its tests (T035) run after T029.
- **US4 (P4)**: After Foundational. Independent of US2 and US3.
- **Restyle (Phase 9)**: After US5. T062 waits on Dave's palette decision and T071 on his copy approval. T064 comes before T065, T066, and T069, which use the sign. T072 and T073 come last.
- **US5 (P5)**: After US2, because the finder reuses the statewide beat's map and clock. Its data tasks (T053 to T057) can start alongside the page tasks (T058, T059).

### Within Each User Story

- Data before page. Page modules before layout. Layout before tests that measure it.

### Parallel Opportunities

- Setup: T002, T003, T004, and T005 together after T001.
- Foundational: T007, T008, T009, T010, and T014 together. T015 and T018 once trips exist.
- US1: T021 and T022 together.
- US3: T032, T033, and T036 together.
- US4: T039 and T040 together, and the whole story alongside US2.
- Polish: T043 and T044 together.

---

## Parallel Example: Foundational inputs

```text
Task: "Search for border memory clinics and record them in data/interim/border_clinics.csv" (T007)
Task: "Check about 20 trips in Google Maps and record them in data/interim/check_trips.csv" (T008)
Task: "Implement pipeline/pipeline/clinics.py" (T009)
Task: "Implement pipeline/pipeline/origins.py" (T010)
Task: "Create data/interim/sources.csv" (T014)
```

## Parallel Example: User Story 1

```text
Task: "Implement the drive-time clock in site/src/clock.js" (T021)
Task: "Implement the Wisconsin locator in site/src/map.js" (T022)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 and Phase 2. The pipeline numbers are the real work.
2. Complete Phase 3: the first screen alone.
3. **Stop and validate**: run a 10-second test with one or two people.
4. A first-screen-only page is a valid fallback entry if time runs short, because it carries the headline.

### Incremental Delivery

1. Setup and Foundational: numbers exist and pass the build checks.
2. US1: the first screen carries the headline.
3. US2: the guided story, which is what earns the creativity score.
4. US3 and US4: accessibility and transparency, both scored by the rubric and required by the constitution.
5. Polish: deploy, check, self-score, submit.

---

## Notes

- [P] tasks touch different files and have no unfinished dependencies.
- Tasks marked **Dave:** need Dave. Claude prepares the material but does not send, publish, or submit.
- Commit after each task or logical group with a single-line Conventional Commits message.
- Every number on the page comes from `story.json`. A number typed into HTML is a bug.
