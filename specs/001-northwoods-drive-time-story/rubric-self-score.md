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

## Risks checked against the misleading-visualization rule

- No truncated axes: there are no axes. Drive-time bands are ordinal, light to dark.
- No causal claim: the page shows distance to care and does not claim that distance causes
  outcomes, and it makes no recommendations (FR-009).
- Drive times are calibrated against Google Maps on 22 check trips. The story's two named trips
  are within the SC-002 tolerance. Three check trips miss it (Florence, Vernon, and Burnett
  counties, up to 14.9 minutes off). Their areas are on the statewide map, so a tract near a band
  edge there could be shaded one band off. The method note on the page states the largest error.
