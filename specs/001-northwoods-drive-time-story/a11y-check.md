# Accessibility and first-screen checks: 001 Northwoods drive-time story

Results of the manual and scripted checks in `quickstart.md`, steps 3 and 5.

## Thumbnail legibility (T043, FR-021)

- **Date:** 2026-12-14
- **How:** `site/scripts/render-static.js` renders the first screen at 1366 by 768 to
  `site/public/thumbnail.png`. The build copies it to `dist/thumbnail.png`. The PNG was scaled
  down to 400 and 300 pixels wide with `sips -Z` and checked by eye.
- **Result:** Pass. At both widths the headline ("In Wisconsin's Northwoods, the nearest memory
  clinic is close to two hours away.") and the clock reading "2 hr 02 min" are readable. The dek,
  the locator caption, and the clock's origin label are too small to read at 300 pixels. They
  support the headline but are not needed to understand it.

## First screen load time (T044, SC-004)

- **Date:** 2026-12-14
- **How:** `node site/scripts/load-time.js` after `npm run build`. The script serves `dist/` with
  `vite preview`, turns off the browser cache, throttles the network through the Chrome DevTools
  Protocol, and times from navigation until the page marks the first screen drawn (headline,
  hero clock, and locator map). Budget: 3 seconds. `--identity` asks the server not to compress,
  which is the worst case if the host does not gzip `.topojson` files.
- **Change made:** the first run failed the uncompressed slow 4G case (3.46 s), because the
  first screen waited for the 287 KB tract map that only beat 3 uses. `site/src/main.js` now
  draws the first screen from `story.json`, `sources.json`, and `context.topojson`, then fetches
  the tract map and routes.

| Connection | Compression | Laptop 1366 by 768 | Phone 390 by 844 | Result |
| --- | --- | --- | --- | --- |
| Home broadband (10 Mbps, 40 ms) | gzip | 0.30 s | 0.30 s | Pass |
| Home broadband (10 Mbps, 40 ms) | none | 0.44 s | 0.43 s | Pass |
| Slow 4G (1.6 Mbps, 150 ms) | gzip | 1.25 s | 1.25 s | Pass |
| Slow 4G (1.6 Mbps, 150 ms) | none | 1.94 s | 1.96 s | Pass |

Slow 4G is the Lighthouse mobile throttling profile, harsher than the "typical home connection"
in SC-004. These times are from a local server. Recheck on the deployed GitHub Pages URL in
T048.

## Keyboard, VoiceOver, and reduced motion (T037)

- **Date:** 2026-12-14
- **How:** a Playwright script drove Chrome with the Tab key through the whole page, at 1366 by
  768 and at 390 by 844, with reduced motion off and on. At each stop it logged the focused
  element, its outline, whether it was on screen, the map clock, and the map's text alternative,
  and saved a screenshot of each story step. The screenshots were checked by eye. These were
  scripted runs, not a person at the keyboard.

### Keyboard (FR-018)

- **Result:** Pass, after a fix.
- Tab order: skip link, the four story steps in order, the source links, then the OpenStreetMap
  credit. 17 stops, with no traps. Every stop shows the 3 px orange focus outline and is on
  screen when focused.
- Each step updates the map and its text alternative when it takes focus.
- **Fixed:** with motion on, tabbing to the drive step left the map clock partway (54 min on the
  laptop, 1 hr 19 min on the phone). The drive is tied to scroll position, and focus jumps the
  page instead of scrolling through it. `site/src/beats.js` now plays the drive to the end over
  4 seconds when the step gets keyboard focus. By design it starts only on `:focus-visible`
  focus, so a mouse click should not start it, and scroll progress is ignored once it finishes.
  Neither of those two cases was tested. The test "keyboard focus on the drive step plays the trip to
  the end" in `site/tests/a11y.spec.js` covers it.

### Reduced motion (FR-015)

- **Result:** Pass. With reduced motion on, each step shows its end state as soon as it takes
  focus: the full route and "2 hr 02 min" on the drive step, "3 min" on the Madison step, and
  the statewide map with its legend on the last step.

### VoiceOver (FR-016)

- **Date:** 2026-12-30
- **How:** Dave listened to the page with VoiceOver on his Mac.
- **Result:** Pass, after two fixes. Dave reported that the finished pass went well.
- **Fixed in 162a2bb:** in the state map's legend, the end of each count ran into the next drive
  time ("637,200 30 to under 60 minutes"). Each row is now one sentence. Dave heard the fix.
- **Fixed in e27ef0c:** "2 hours 4 minutes" came up six times before the state map, and the Madison
  step did not sound like a comparison. The time now comes up three times, the first sign is one
  sentence, and the step is headed "Compared with Madison". VoiceOver skips the sign in that step
  because the paragraph beside it gives both times.
- **Kept:** "Skip to method and sources" is read first, so people can jump past the story.
- **Tests:** `npm run check` passed 40, 2 skipped, run by Dave before the second deploy.

## Recheck after the road sign restyle (T073)

- **Date:** 2026-12-14, on branch `001-road-sign-restyle`.
- **Thumbnail:** Pass. `site/scripts/render-static.js` now waits for the Overpass font before
  it captures. Scaled to 300 and 400 pixels wide with `sips -Z` and checked by eye: the headline,
  "Green Bay", and "2 hr 02 min" are readable at both widths. The dek and the sign's last line
  are too small at 300 pixels, as before.
- **Load time:** Pass. Same script and budget as T044. The font files and larger stylesheet
  add about 0.4 s to the uncompressed slow 4G case (1.94 s to 2.32 s on the laptop).

| Connection | Compression | Laptop 1366 by 768 | Phone 390 by 844 | Result |
| --- | --- | --- | --- | --- |
| Home broadband (10 Mbps, 40 ms) | gzip | 0.30 s | 0.28 s | Pass |
| Home broadband (10 Mbps, 40 ms) | none | 0.41 s | 0.40 s | Pass |
| Slow 4G (1.6 Mbps, 150 ms) | gzip | 1.17 s | 1.17 s | Pass |
| Slow 4G (1.6 Mbps, 150 ms) | none | 2.32 s | 2.33 s | Pass |

- **Keyboard and reduced motion:** Pass in the automated tests only. `npm run check` passed
  all 22 tests at both viewports, including "every step is reachable by keyboard", "keyboard
  focus on the drive step plays the trip to the end" (the counter reaches 2:02), "reduced
  motion: the drive step shows the full trip at once", and axe-core with no WCAG 2.2 AA
  violations. The scripted Tab walk with screenshots from T037 was not repeated.
- **Signs and screen readers:** drive times on the signs carry a hidden spoken form ("2 hours 2
  minutes") and hide the "2 hr 02 min" form from screen readers; the arrow and divider are
  hidden. The counter sits in the map graphic, which screen readers skip; the step text carries
  the same numbers. Not yet heard with VoiceOver.

## Recheck after the motion work (T096)

- **Date:** 2026-12-15, on branch `001-consistency-depth`, not yet deployed.
- **Automated:** `npm run check` passed 27 tests, 1 skipped (the phone-only finder test skips
  on the laptop), at 1366 by 768 and 390 by 844. Two tests are new: reduced motion shows the
  race, the stat number, and the finder pick at their end states at once, and the counting
  numbers are hidden from screen readers with their final value in hidden text. The beat 2 test
  now counts the two trips only, since the race draws over a faint copy of the Crandon route.
- **Load time:** Pass. `npm run load-time`: 0.29 s on home broadband and 1.17 s on slow 4G at
  both viewports, 143 to 144 KB, the same as before. GSAP is a separate 27.4 KB (gzip) file
  that loads with the map files, after the first screen.
- **Screenshots:** frames captured mid-drive, mid-race, at the end of the race, mid-fill, and
  after a Rhinelander pick, at both viewports, then after scrolling back to the drive. The first
  pass found the finder map stuck at the statewide framing when a late scroll event stopped the
  zoom; fixed by resetting the zoom whenever an animation stops. A second pass found that a late
  step event could skip redrawing the pick; fixed by guarding only the pick's own animation.
  No console errors.
- **Not done:** VoiceOver (T037) and a by-hand run with reduced motion on in a real browser.

## Recheck after the wayfinding work (T102)

- **Date:** 2026-12-15, on branch `001-consistency-depth`, not yet deployed.
- **Automated:** `npm run check` passed 29 tests, 1 skipped, including a new wayfinding test:
  the race stays put when scrolling stops, the drive's status line changes on arrival, the
  active step is marked, and the progress marker moves. axe-core passes with the faded step text.
- **Step handoffs, measured by scrolling in 20 px steps:** text and map disagree for 40 px at
  1366 by 768 (was 80 to 100 px at each of two handoffs), 60 px at 1533 by 1083 (was 140 and
  80 px), and 40 px at 1920 by 1080. The drive's text holds still for 0.47, 0.59, and 0.57
  screens (was 1.1 and 1.2).
- **Found and fixed on the way:** sizing steps to their text with margins between them made the
  map switch half a gap late (220 to 280 px of disagreement); moving the gap into each step's
  padding fixed it. A red rule on the whole step box ran far past the text; it is now drawn
  beside the text only.
- **Load time:** Pass. 0.28 to 0.29 s on home broadband and 1.16 to 1.17 s on slow 4G, 144 to
  145 KB. The thumbnail did not change.
- **Keyboard:** a scripted Tab walk at 1366 by 768 reached 2:02 on the drive step and on the
  race step, with Madison marked "arrived".
- **Not done:** VoiceOver (T037).

## Deploy of the map as text and text resize work (T113, T114, 2026-12-16)

- **Deploy:** main at ca1105e, Pages run 49788011624, success.
- **Live check** at laptop (1366 by 768) and phone (390 by 844): 72 county rows, 31 clinics, the
  state step link opens the table, Forest reads 2,380 people 65 and older, 2 hr 03 min, 100%. At
  double text size no sideways scroll. No download links, page errors, or failed requests.

## Map as text, text resize, and band contrast (T113 to T115, 2026-12-15)

From the review against university guides (`dataviz-practices-review.md`).

- **Clinic names and a table (T113, FR-048):** clinic names showed only on mouse hover, and the
  map is hidden from screen readers. The page now lists all 31 clinics and a 72-county table
  under "The map as text". The build checks the table: its people 65 and older sum to the
  legend's total and its 90-minute counts to the stat sign's.
- **Text resize and spacing (T114):** at double text size with WCAG 1.4.12 spacing, the progress
  marker ran 124 px past a 1366 px screen. Its container queries now use rem. The new test passes
  at laptop and phone sizes: no sideways scroll, no clipped text.
- **Band contrast (T115):** UW-Madison's complex images guidance asks 3:1 for chart marks such as
  bars and lines. Neighboring bands measure 1.61, 2.25, and 2.37 to 1, and the lightest band
  against the page measures 1.12 to 1 (computed from the band colors in `site/styles.css`). A
  four-class, one-hue ramp cannot reach 3:1 between every pair while staying light to dark.
  Decision: keep the ramp. Color is never the only cue: the state outline (1.4 px, text color)
  edges the lightest band against the page, every band has a text label and a count in the
  legend, the step text states the finding, the finder gives each place's band in words, and the
  county table gives the same figures as text.
- **Checks:** strict build passed; `pytest` 18 passed; `npm run check` 40 passed, 2 skipped.

## Deploy of the adaptive layout work (2026-12-15)

- **Deploy:** main at 548fcea, Pages run 49574146322, success.
- **Live check** at 320 by 568, 768 by 1024, and 1366 by 768: no sideways scrolling, first-screen
  sign above the fold at each, first-screen scale 72%, 100%, and 100%, map 320, 367, and 695 px
  wide, no failed requests or page errors.

## Deploy of the credits lines and repo links (2026-12-15)

- **Deploy:** main at 66308cb, Pages run 49665492638, success.
- **Live check** at 1366 by 768 and 390 by 844: the credits read on four lines ("Built with D3,
  TopoJSON, Scrollama, and GSAP.", "Set in Overpass.", "Software licenses", "Code and data on
  GitHub"); the GitHub link goes to the public repo and "full log" in the AI-use paragraph to
  `ai-use.md` on `main`; `licenses.txt` returns 200; no sideways scrolling, failed requests, or
  page errors.

## Deploy of the phone map panel and label fixes (T112, 2026-12-15)

- **Deploy:** main at dbc2925, Pages run 49652872852, success.
- **Live check:** scrolling the story in 60 px steps from the trip to the finder, no story card was
  drawn over the map at any stop, at 390 by 844 (checked by the element on top at each overlap)
  or at 1366 by 768 (no card box meets the map box). Signs read "Nearest network memory clinic";
  the legend reads "30 to under 60 minutes"; no sideways scrolling, failed requests, or page errors.

## Deploy of the fact-check copy fixes (T111, 2026-12-15)

- **Deploy:** main at 1ba0edb, Pages run 49635294331, success.
- **Live check** at 1366 by 768 and 390 by 844: new wording present, old wording gone (details in
  `fact-check.md`); no SVG `<title>`; no sideways scrolling; no failed requests or page errors.

## Deploy of the map tooltip fix (T110, 2026-12-15)

- **Deploy:** main at fee9007, Pages run 49633484421, success.
- **Live check** at 1366 by 768: no SVG on the page has a `<title>`; the map's text alternative
  is a `<desc>`; hovering a clinic on the state map shows the page's own pop-up ("Aurora Two
  Rivers Memory Assessment Clinic, Two Rivers"); no failed requests or page errors.

## Deploy of road routes and the road-class fix (2026-12-15)

- **Deploy:** main at e25bec0, Pages run 49632462213, success. Also live since the earlier
  deploys today: the stat sign fix (T105), sign posts (T106), and library credits (T109).
- **Live check** at 1366 by 768 and 390 by 844: first-screen sign 2 hr 04 min; stat sign 34,400;
  picking Ackley draws the road (no straight line) and its sign reads 1 hr 28 min; the method note
  names Ackley at 88 minutes against 78; the "Software licenses" link is present; no sideways
  scrolling, no failed requests or page errors.

## Road routes and the road-class fix (T107, T108)

- **Date:** 2026-12-15, on branch `001-road-routes`, not yet deployed.
- **Found by:** checking Ackley to Marshfield in Google Maps: 1 hr 18 min (75.3 mi) against
  2 hr 20 min on the page. Valhalla spent 56 minutes on 7.5 km of Pine River Road at the start.
- **Measured before the fix:** 18 of the first 414 finder routes spent 10 minutes or more below
  20 km/h. **Batch against single:** 306 of 313 sampled trips matched within half a minute; one
  tract changed band.
- **Numbers that change on the page:** headline 2 hr 02 min to 2 hr 04 min (round trip 4 hr 04
  to 4 hr 08); 33,494 to 34,414 people 65 and older 90 minutes or more away (stat sign 33,500 to
  34,400); within an hour 92.3% to 92.1% (still 92%); Oneida and Vilas share 52% to 51%;
  calibration factor 0.9336 to 0.9465; 76 of 1,909 finder places change band.
- **Checks:** strict build passed; 18 pipeline tests passed; `npm run check` passed 36, 2 skipped,
  after merging main; 17-size sweep all pass; load time 0.29 to 0.30 s broadband, 1.18 s slow 4G,
  146 to 147 KB.
- **Looked at:** La Pointe (Madeline Island) draws its ferry crossing with a dashed connector from
  the town's point; the method note names Ackley, 88 minutes against 78.

## Sign posts (T106)

- **Date:** 2026-12-15, on branch `001-sign-posts`.
- Posts are CSS pseudo-elements, so they carry no text and screen readers never meet them.
- **Sweep of 17 window sizes:** all pass. The extra height moved the first-screen scale at 320
  by 568 from 72% to 68%; every other size is unchanged.
- **Automated:** `npm run check` passed 30, 2 skipped. **Load time:** 0.29 to 0.30 s on home
  broadband, 1.17 to 1.18 s on slow 4G, 145 to 146 KB.
- `thumbnail.png` and `beat-3.png` were regenerated with the posts.
- On phones each sign floats over the map, so its post stands on the map.

## Stat sign flagged by an automated scan (T105)

- **Finding:** Dave's WCAG scan flagged `.sign__stat` ("33,500") as a paragraph styled as a
  heading (best practice, not a WCAG failure). The number is a figure, not a section title, so a
  heading would be wrong. The fair part: the number and its sentence were two paragraphs.
- **Fix:** one paragraph holding both. Playwright's accessibility snapshot reads "33,500 people 65
  and older live 90 minutes or more from a memory clinic"; in Chrome's accessibility tree the
  number and sentence are separate text runs inside one paragraph. The count-up digits stay hidden
  from screen readers (FR-038).
- **Checks:** `npm run check` passed 30, 2 skipped; static images unchanged.

## Recheck after the adaptive layout work (T104)

- **Date:** 2026-12-15, on branch `001-responsive-fit`, not yet deployed.
- **Sweep of 17 window sizes**, from 320 by 568 to 3440 by 1440, including 844 by 390 (phone held
  sideways) and portrait tablets. Each size checked the first screen (sign cut off, sign over the
  headline), sideways scrolling, and map labels at the drive, the race, and the state map.

| Window | Before | After |
| --- | --- | --- |
| 320 by 568 | sign cut off by 122 px; scrolls sideways 81 px; marker covers a label | pass, first screen at 72% |
| 360 by 740, 390 by 844 | scrolls sideways 41 px and 11 px | pass |
| 844 by 390 | first screen far too tall; map 232 px wide; labels spill and overlap | pass, first screen at 60% |
| 768 by 1024, 820 by 1180 | map 163 and 210 px wide; labels spill; scrolls sideways | pass, map 367 and 395 px wide |
| 1024 by 768 | sign cut off by 50 px | pass, first screen at 76% |
| 1280 by 650 | pass | pass, first screen at 96% |
| Others (430 to 3440 wide) | pass | pass |

- **Causes found:** the map SVG's own drawing size held the phone column at 401 px; the legend
  rows' fixed columns needed 336 px; the text column took its full 480 px before the map got any
  space; the progress marker (429 px) overflowed narrow maps.
- **Found by looking, not by the first sweep:** at 768 by 1024 the first screen fit but the sign
  covered a headline squeezed to a narrow strip; the sweep and the new test now check for it.
  At 320 px the marker overlapped the counter by 2 px; the dots-only form now leaves 32 px.
- **Automated:** `npm run check` passed 30 tests, 2 skipped (each runs at one viewport only),
  including the new layout test across 10 sizes.
- **Load time:** Pass. 0.29 s on home broadband and 1.16 to 1.17 s on slow 4G, 145 to 146 KB.
  The thumbnail did not change; in `beat-3.png` only the legend's clinic dot changed, from an oval
  to a circle.
- **Known limit:** on a phone held sideways (844 by 390) the "near Crandon" label sits over its own
  dot during the drive.

## Deploy of the motion and wayfinding work (2026-12-15)

- **Merged:** `001-consistency-depth` fast-forwarded into `main` at 1a5d52e and pushed.
- **Deployed:** Pages workflow run 49567362307 succeeded. Its only warning is GitHub's notice that
  Node.js 20 actions now run on Node.js 24.
- **Live check:** https://dmlyons2.github.io/northwoods-drive-time/ at 1366 by 768 and 390 by
  844. The drive reached 2:02 and its status line read "Arrived in Green Bay. Keep scrolling."
  The race stood at 0:52 partway into the Madison step and at 2:02 at its end. The progress marker
  moved from The trip to Madison to The state. The GSAP file loaded (HTTP 200), with no failed
  requests and no console errors.

## Deployed page (T048, FR-020, SC-004)

- **Date:** 2026-12-14.
- **URL:** https://dmlyons2.github.io/northwoods-drive-time/, deployed by `.github/workflows/pages.yml` from `main` in https://github.com/dmlyons2/northwoods-drive-time.
- **How:** a Playwright script opened the URL in a fresh browser context (no cookies or saved login, the same as a private window) at 1366 by 768 and 390 by 844, waited for the first screen, the map, and the finder to load, searched for Rhinelander, and logged every request host, failed response, and console error.
- **Result:** Pass at both sizes. The page returned HTTP 200 with no redirect, has no login field and no download control, and made requests only to `dmlyons2.github.io`. The first-screen sign read Green Bay, 2 hr 02 min; the sources list had 12 entries; the finder named Marshfield, about 1 hour 43 minutes away.
- **Fixed:** the first run logged one console error, a 404 for `/favicon.ico`, because the page named no icon. A road sign icon (`site/public/favicon.svg`) was added and deployed; the rerun logged no console errors at either size.
- **Load time on the live page:** Pass. `node site/scripts/load-time.js --url <address>` (option added for this check). GitHub Pages compresses the data files (`tracts.topojson` is served with `content-encoding: gzip`).

| Connection | Compression | Laptop 1366 by 768 | Phone 390 by 844 | Result |
| --- | --- | --- | --- | --- |
| Home broadband (10 Mbps, 40 ms) | gzip | 0.41 s | 0.34 s | Pass |
| Home broadband (10 Mbps, 40 ms) | none | 0.59 s | 0.45 s | Pass |
| Slow 4G (1.6 Mbps, 150 ms) | gzip | 1.22 s | 1.22 s | Pass |
| Slow 4G (1.6 Mbps, 150 ms) | none | 2.38 s | 2.40 s | Pass |
