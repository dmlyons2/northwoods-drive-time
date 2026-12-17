# Submission: Bucky's Data Viz Challenge 2027

- **Task:** T051 (FR-021, SC-007)
- **Track:** faculty and staff
- **Due:** 11:59 pm Wednesday, January 6, 2027, through the contest's Google Form
- **Status:** draft for Dave's review. Dave submits the form himself.

## Title

Close to two hours: memory clinics and Wisconsin's Northwoods

## Description

247 words (limit 250).

In Wisconsin's Northwoods, the nearest memory clinic in the state's network is close to two hours
away.

The scroll story starts with one drive. A woman takes her father from near Crandon, in Forest
County, to his first memory evaluation at Prevea Health Clinic in Green Bay. A clock counts the
drive as the route draws: about 2 hours 4 minutes each way. From downtown Madison, the nearest
clinic is 3 minutes away.

The map then pulls back to the whole state, shading every census tract by its drive to the
nearest clinic in the Wisconsin Alzheimer's Institute network. About 92% of Wisconsinites 65 and
older live within an hour of one. The longest drives, 90 minutes or more, cluster in the
Northwoods. Of the roughly 34,400 people 65 and older that far from a clinic, 62% live in four
Northwoods counties. At the end, readers pick any of 1,909 Wisconsin cities, villages, and towns
and get a road sign with its drive time.

The caregiver is a composite, and every trip starts at a census tract's population center, never
a real home. Drive times come from OpenStreetMap roads, checked against Google Maps on 22 trips.
The page names its sources, method, and limits, and the code and data are public. It works with
a keyboard, honors reduced motion, describes each map in text, and gives the state map as a
county table.

The piece shows the gap. It does not say where new clinics should go.

## Other form fields

- **Public URL:** https://dmlyons2.github.io/northwoods-drive-time/
- **Thumbnail:** `site/public/thumbnail.png` (the first screen, also deployed at
  https://dmlyons2.github.io/northwoods-drive-time/thumbnail.png)
- **AI use, if the form asks:** Claude Code (Anthropic) helped research the contest and prior
  work, write the data pipeline and the page, and look up reference drive times. Dave Lyons made
  every design and data decision and checked the results. Full log:
  https://github.com/dmlyons2/northwoods-drive-time/blob/main/specs/001-northwoods-drive-time-story/ai-use.md

## Sources

| Claim in the description | Source |
| --- | --- |
| Headline | `story.json` `headline`, same as the page |
| Near Crandon, Forest County, to Prevea Health Clinic, Green Bay | `story.json` beat 1 `origin_label`, `clinic_name`, `clinic_city` |
| About 2 hours 4 minutes each way | `story.json` beat 1 `minutes`: 124 |
| From downtown Madison, 3 minutes | `story.json` beat 2 `origin_label`, `minutes`: 3 |
| About 92% of people 65 and older within an hour | `story.json` beat 3 `share65_within_60`: 92 |
| About 34,400 people 65 and older at 90 minutes or more | `story.json` beat 3 `pop65_ge90`: 34,414, rounded to the hundred as the page does |
| 1,909 places in the finder | `story.json` `places.count`: 1909 |
| Checked against Google Maps on 22 trips | `story.json` `calibration.check_trips`: 22 |
| 62% in four Northwoods counties | `story.json` `counties` `pop65_ge90` for Florence, Forest, Oneida, and Vilas: 21,224 of 34,414 |
| Keyboard, reduced motion, text descriptions, county table | `a11y-check.md` and the Playwright tests; no claim that a screen reader was tested by a person (VoiceOver pass is T037) |
