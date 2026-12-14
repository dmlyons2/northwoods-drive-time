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

## Risks checked against the misleading-visualization rule

- No truncated axes: there are no axes. Drive-time bands are ordinal, light to dark.
- No causal claim: the page shows distance to care and does not claim that distance causes
  outcomes, and it makes no recommendations (FR-009).
- Drive times are calibrated against Google Maps on 22 check trips. The story's two named trips
  are within the SC-002 tolerance. Three check trips miss it (Florence, Vernon, and Burnett
  counties, up to 14.9 minutes off). Their areas are on the statewide map, so a tract near a band
  edge there could be shaded one band off. The method note on the page states the largest error.
