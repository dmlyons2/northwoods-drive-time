# Rubric self-score: 001 Northwoods drive-time story

Scored against the BTAA 2026 faculty/staff judging guide
(https://btaa.org/docs/default-source/research-data/btaa-ldw-2026-data-viz-scoring.pdf). Judges
score four categories from 1 to 10. The guide also says a misleading visualization gets the
lowest score in every category.

## Provisional score, 2026-12-14

Scored by Claude from the local preview of commit `ec57f51`, before deploy. This is an early read
to find the weakest area. T050 repeats the score on the deployed page, and Dave should check it.

| Category | Score | Why |
| --- | --- | --- |
| Visual Design and Presentation | 8 | One validated blue ramp, direct labels, a legend, readable type, alt text that follows the story, keyboard and reduced-motion support. Lost points: on the phone the statewide map is small under the clock, the dek is hidden under 760 px, and the clinic label in the drive step runs onto the Lake Michigan shoreline. |
| Clarity of Communication | 9 | The first screen states the finding in one sentence and shows it on a clock. Every number comes from the pipeline, sources and method are on the page, and the caregiver is labeled as a composite. Not a 10 until the 10-second test (T045) confirms that strangers get it. |
| Creativity and Innovation | 6 | The drive clock and the animated route are more than a standard map, but the payoff is a shaded drive-time choropleth, which the rubric's 5 band calls a "standard or overused visualization type". Scrollytelling is itself a familiar form. |
| Audience Understanding & Insight | 7 | Generally understandable with little effort, and the "each way" line invites the viewer to think about the round trip. The 10 band asks to encourage audience inference: the story tells the viewer what to conclude, and nothing asks them to relate it to their own place. |
| **Total** | **30 of 40** | |

## Weakest area

Creativity and Innovation, then Audience Understanding & Insight. Both turn on the same gap: the
viewer watches one trip and then a familiar map, and has nothing to do or compare for
themselves.

## Rescore after find your town and the road sign restyle (T075), 2026-12-14

Scored by Claude from screenshots of the local build of branch `001-road-sign-restyle` at 1366
by 768 and 390 by 844, compared with the renders in `design/renders/`. Still provisional: the
same reviewer built the page, and T050 repeats the score on the deployed page.

| Category | Score | Change | Why |
| --- | --- | --- | --- |
| Visual Design and Presentation | 9 | +1 | One visual identity across every section: guide signs, a red "On the road" counter, sign-chip labels, and a pine ramp that passes the palette check. Lost a point: on the phone the finder card covers most of the map, and the lightest band is 1.12:1 on cream (accepted by decision, carried by outlines and labels). |
| Clarity of Communication | 9 | 0 | The first-screen sign reads as one sentence: nearest memory clinic, Green Bay, 2 hr 02 min. Not a 10 until the 10-second test (T045). |
| Creativity and Innovation | 7 | +1 | The highway sign turns the drive time into a familiar roadside object, and "Make your own sign" reuses it for the reader's town. The payoff is still a drive-time choropleth. |
| Audience Understanding & Insight | 8 | +1 | The finder answers "what about where I live?", and its comparison line puts the reader's time beside near Crandon and downtown Madison, so the reader draws the conclusion. |
| **Total** | **33 of 40** | **+3** | |

## Score of the deployed page (T050), 2026-12-15

Scored on the live page at commit 1f64511 (after the road-class fix T108, the tooltip fix T110,
and the fact-check copy fixes T111) by a separate Claude agent acting as a judge. It had the
official guide (fetched again from the URL above), twelve screenshots of the live page (each step
at 1366 by 768 and 390 by 844), `a11y-check.md`, and `fact-check.md`, and it did not see the
earlier scores. Claude then checked its main claims against the screenshots and the code (notes
below the table). Dave should still check the score; the earlier sections above used 2 hr 02 min
and 33,500, which T108 changed to 2 hr 04 min and 34,400.

| Category | Score | Why |
| --- | --- | --- |
| Visual Design and Presentation | 7 | Band "effective visuals, minor design inconsistencies or clutter". The road-sign identity, color, and type are strong on the laptop. On the phone, overlays cover the data where the story points: the step card covers the route, and the 34,400 sign covers the 90-minute band. The state step on the laptop is dense, with two legends for one encoding. A screen reader test by a person (VoiceOver, T037) has not been run. |
| Clarity of Communication | 8 | The headline and sign carry the message on first view; sources carry retrieval dates; the method note covers calibration, error, and limits. Held back by number load in beats two and three (2:04, 1:48, 23 min, 92%, 51%, 29% against 18%, 34,400), and the signs say "Nearest memory clinic" without "network". |
| Creativity and Innovation | 8 | The road sign, the real-time drive counter, and "Make your own sign" are fresh for this contest; a scroll-driven route map with a choropleth is an established form, so "interesting but not unique". |
| Audience Understanding & Insight | 8 | Good guidance (progress marker, trip, Madison contrast, state, your town); the finder invites the reader's own conclusion, and the follow-up visit turns 2:04 into a day. Not 9 to 10: no layer of need, and 30-minute bands flatten differences. |
| **Total** | **31 of 40** | |

**Misleading-visualization check:** none found. The legend bars start at zero and measure in
proportion to their counts (193, 102, 15, 10 px against 637,200 to 34,400); no causal claim; chart
types fit; the numbers agree with each other and with `fact-check.md`.

**Claude's check of the judge's claims:** confirmed in the phone screenshots that the stat sign
covers the Northwoods band (beat three) and the step card covers the top of the route (beat two).
Confirmed that bands include their lower edge (`band_for` in `pipeline/pipeline/config.py`), so
the legend's "30-60 / 60-90" is ambiguous at exactly 60. The "1:29" chip and text cut at the
screen edges were captured mid-scroll and mid-race; a reader passes through those frames, but
they do not hold.

**Why the total fell from 33:** the earlier scores came from the builder of the page. The judge
scored Visual Design 2 lower, mostly for the phone overlays, and Clarity 1 lower, and scored
Creativity 1 higher.

## Weakest area (T050)

Visual Design and Presentation, almost all of it the phone layout. The judge's fixes, ranked by
score gain per effort:

1. Keep step cards and the stat sign off the map on the phone, so they never cover the Northwoods
   or the route.
2. Small copy fixes: "Nearest network memory clinic" on the signs, "so far" on the race chips, and
   legend bands that do not share an edge ("30 to 59").
3. Lighten beat three's paragraph and merge its two legends; run VoiceOver (T037).

Optional, for Insight: a layer of need (for example people 65 and older per tract). The judge
notes that this pulls against the page's stance of showing the gap only (FR-009).

## Risks checked against the misleading-visualization rule

- No truncated axes: the map has no axes, drive-time bands are ordinal, light to dark, and the
  legend bars start at zero.
- No causal claim: the page shows distance to care and does not claim that distance causes
  outcomes, and it makes no recommendations (FR-009).
- Drive times are calibrated against Google Maps on 22 check trips, and since T108 all 22 pass
  SC-002 (largest error 9.8 minutes). The headline trip reads 2 hr 04 min against 1 hr 55 min in
  Google Maps, inside the tolerance. Of 6 finder hand checks, Ackley misses by 0.1 minute past the
  tolerance, and the method note names it.
