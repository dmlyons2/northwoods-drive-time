# Quickstart: build and validate the Northwoods drive-time story

Phase 1 output for [plan.md](plan.md). This guide proves the feature works end to end. Implementation detail belongs in `tasks.md`.

## Prerequisites

- `uv` with Python 3.12 or later, Node.js 22 or later with `npm`, and Google Chrome (the tests drive Chrome).
- Network access to the Census and Valhalla services for the first run. Later runs reuse the cache in `data/raw/`, which is not committed. A first run from a clean clone downloads the 264 MB Census bulk DHC file and takes several hours of Valhalla requests.
- Optional: `CENSUS_API_KEY` in the environment. Without it, the pipeline uses the Census bulk DHC files (research R5).

## 1. Build the data

Install the page's packages first: the pipeline runs the mapshaper copy in `site/node_modules`.

```sh
npm --prefix site ci
uv run --project pipeline python -I -m pipeline.build --strict
```

Expected:

- `data/interim/clinics.csv`, `origins.csv`, `trips.csv`, `calibration.json`, and `sources.csv` are written.
- `site/public/data/` holds the files listed in [contracts/story-data.md](contracts/story-data.md).
- The build checks in that contract all pass. With `--strict`, a failed check stops the build and names the rule.
- With the same `data/raw/` cache, the rebuilt files match the committed ones except `story.json` `built`, the build date.

## 2. Run the pipeline tests

```sh
uv run --project pipeline pytest pipeline/tests
```

Expected: tests pass for clinic access rules (no restricted clinic included), Northwoods county rules, SC-002 on every story trip, and the absence of tract-level values in shipped files.

## 3. Run the page locally

```sh
npm --prefix site run dev
```

Open the printed local URL. Then check:

| Check | How | Pass when |
|---|---|---|
| First screen (FR-001) | Load at 1366 by 768, then at 390 by 844 in device mode | Headline, clock, and locator all visible with no scrolling |
| Beats (FR-002 to FR-005) | Scroll top to bottom, then back up | Route and clock advance together; beats re-enter correctly |
| Reduced motion (FR-015) | Turn on reduced motion in macOS accessibility settings and reload | No animation; every number still shown |
| Keyboard (FR-018) | Tab and arrow through the whole page | Every step and link reachable with visible focus |
| Screen reader (FR-016) | VoiceOver through the page | Each beat's finding and minutes are read aloud |

## 4. Automated page checks

```sh
npm --prefix site run check
```

Expected: no axe-core violations at WCAG 2.2 AA, palette contrast and color-vision checks pass, and the Playwright tests pass at laptop and phone sizes. Then check the first-screen load time:

```sh
npm --prefix site run load-time
```

Expected: every case passes on broadband and slow 4G (SC-004).

The thumbnail and the no-script beat images are committed in `site/public/`. After a change to the first screen or a beat's end state, refresh them with `node site/scripts/render-static.js` (run from `site/`, with no other preview on port 4174).

## 5. Human checks before submitting

- **10-second test (SC-001)**: show the first screen to 5 people who have not seen it. Pass when at least 4 state the headline. Record answers in `specs/001-northwoods-drive-time-story/ten-second-test.md`. Dave chose not to run it for this entry (T045).
- **Fact re-check (SC-006)**: re-check every number and claim on the page against `data/interim/` and the cited sources.
- **Rubric self-score (FR-022)**: score the four BTAA categories and record the weakest area in `specs/001-northwoods-drive-time-story/rubric-self-score.md`.
- **Public URL (FR-020)**: open the deployed URL in a private window. Pass when it loads with no login and offers no download.
