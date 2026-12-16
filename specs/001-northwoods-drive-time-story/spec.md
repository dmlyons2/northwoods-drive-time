# Feature Specification: Northwoods memory clinic drive-time story

**Feature Branch**: `001-northwoods-drive-time-story`

**Created**: 2026-12-14

**Status**: Draft

**Amended**: 2026-12-14. Added User Story 5, "Find your town" (FR-023 to FR-027, SC-008), after a provisional rubric self-score found Creativity and Audience Insight the weakest areas.

**Amended**: 2026-12-14. Added FR-028 to FR-031 after an independent rubric score of the live page (31 of 40) found the finder contradicting the method note near the state line. Dave chose tiers 1 to 3 of the resulting plan (tasks T078 to T083).

**Amended**: 2026-12-15. FR-007 changed and FR-028 and FR-029 revised: the story counts only the WAI network's memory clinics, in Wisconsin and across the state line alike, and the border check is retired (Dave, 2026-12-15, task T086). A public-page search found general neurology clinics that could evaluate memory both across the line (Ironwood, Iron Mountain, Escanaba) and inside the Northwoods (Rhinelander), so no border rule could be applied evenly. Research R3 has the evidence.

**Amended**: 2026-12-15. Added FR-032 to FR-038, motion and interaction built with GSAP, after Dave chose six of seven proposed changes to raise the design and creativity scores (tasks T088 to T096). The seventh, a drive-time scrubber, was declined.

**Amended**: 2026-12-15. Added FR-039 to FR-042 and revised FR-033 and FR-034, after Dave reported that moving between steps sometimes felt stuck, or ahead of or behind the content (tasks T098 to T102). Measured causes: the drive text held still for about a screen, the race and band fill ran on a clock, the map switched before its text arrived, and nothing showed where the reader was.

**Amended**: 2026-12-15. Added FR-048 after a review against university data visualization guides (`dataviz-practices-review.md`) found that clinic names showed only on hover and the state map had no table. The review also suggested a download of the finder's places; FR-020 and the constitution's BTAA rule forbid downloads, so the page offers none.

**Amended**: 2026-12-15. Added FR-047 after the rubric score of the deployed page (T050) found that on phones the step cards and the stat sign covered the map where the story points: the route in beat two and the 90-minute band in beat three (task T112). The same task adds "network" to the signs, "so far" to the race chips, and band labels that do not share an edge.

**Amended**: 2026-12-15. Added FR-046 after a check of Ackley to Marshfield against Google Maps (140 minutes on the page against 78) found trip starts snapped to the lowest class of road, priced at walking pace (task T108). 18 of the first 414 finder routes lost 10 minutes or more this way. Every drive time was recomputed: the headline trip moves from 2:02 to 2:04, people 65 and older 90 minutes or more from a clinic from 33,494 to 34,414, and 76 of 1,909 finder places change band.

**Amended**: 2026-12-15. Added FR-045 and amended FR-037 after Dave asked that the finder draw the road instead of a straight line (task T107).

**Amended**: 2026-12-15. Added FR-044 after Dave asked that the signs stand on posts like road signs (task T106).

**Amended**: 2026-12-15. Added FR-043 after Dave asked that the layout adapt to whatever window it opens in (tasks T103 and T104). A sweep of 17 window sizes found the map squeezed to 163 px on portrait tablets, sideways scrolling on phones up to 390 px wide, the first-screen sign cut off at 320 by 568 and 1024 by 768, and a broken layout on phones held sideways.

**Amended**: 2026-12-14. Visual direction C, "Road sign" (`design/design-handoff.md`): the first-screen clock becomes a highway-style guide sign, and the beat-one map clock becomes an "On the road" drive-time counter (FR-001, FR-003). The story, data, and message are unchanged.

**Input**: User description: "Northwoods memory clinic drive-time story: an entry for UW-Madison Bucky's Data Viz Challenge 2027 (faculty/staff), due 11:59 pm Wednesday, January 6, 2027. Source brief: specs/ideas/rural-dementia-drive-time.md." The full description, with the problem, slice, non-goals, and success test, is in the brief.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Get the headline from the first screen (Priority: P1)

A person opens the entry's public link, for example a judge, a voter during BTAA Love Data Week, or someone who sees it shared. Before scrolling, they see one headline about the Northwoods, a highway-style sign showing the drive time from near Crandon to the nearest memory clinic, and enough of the map to place it in Wisconsin. Within about 10 seconds they can say the finding in one sentence.

**Why this priority**: This is the success test from the brief and Principle III of the constitution. A viewer who never scrolls still leaves with the message.

**Independent Test**: Show only the first screen to someone who has not seen the piece. Hide it after 10 seconds and ask them to state the finding.

**Acceptance Scenarios**:

1. **Given** a first-time viewer on a laptop, **When** the page finishes loading and they have not scrolled, **Then** the headline, the Crandon drive-time sign, and a Wisconsin locator are all visible without scrolling.
2. **Given** a first-time viewer on a phone in portrait orientation, **When** the page loads, **Then** the same three elements are visible without scrolling and the headline text is legible.
3. **Given** a viewer who looked at the first screen for 10 seconds, **When** asked what the piece says, **Then** they state that the nearest memory clinic is close to two hours away for people in Wisconsin's Northwoods, or an equivalent.

---

### User Story 2 - Feel the trip through the guided story (Priority: P2)

A viewer scrolls and the story unfolds in three beats. First, a composite caregiver drives a parent from near Crandon (Forest County) to the nearest memory clinic. The route draws on the map while a drive-time counter runs to close to two hours. Second, a comparison shows the same kind of trip from Madison taking minutes. Third, the view pulls back to a statewide map shaded by drive time to the nearest clinic, with clinics marked and the Northwoods headline restated.

**Why this priority**: The guided story is what lifts the piece above a standard shaded map on the creativity criterion, and it turns a number into an experience. It depends on Story 1's headline being right, so it comes second.

**Independent Test**: Scroll from top to bottom and confirm each beat appears in order, the drive-time counter ends at the published drive time, and the statewide map matches the published data.

**Acceptance Scenarios**:

1. **Given** the viewer is past the first screen, **When** they scroll into beat one, **Then** the route from the Crandon-area origin to the destination clinic draws progressively and the drive-time counter advances in step until it shows the published drive time.
2. **Given** beat one is complete, **When** the viewer scrolls into beat two, **Then** a Madison trip to its nearest clinic is shown beside or after the Crandon trip, with both drive times readable at once.
3. **Given** beat two is complete, **When** the viewer scrolls into beat three, **Then** the statewide map appears shaded by drive-time band, with every included clinic marked, a legend, and the headline.
4. **Given** the viewer scrolls back up, **When** they return to an earlier beat, **Then** that beat displays correctly again with no leftover state from later beats.
5. **Given** the caregiver appears in the story, **When** the viewer reads beat one, **Then** a visible label states that the caregiver is a composite and that the trip starts at a public census population center, not a real home.

---

### User Story 3 - Experience the story without scrolling animation or sight (Priority: P3)

A viewer who uses a screen reader, navigates by keyboard, or has reduced motion turned on in their device settings gets the same story and the same numbers without depending on animation or color.

**Why this priority**: Principle IV requires accessibility by default, and the rubric scores it under Visual Design and Presentation. The animated story must not be the only way to get the content.

**Independent Test**: Complete the story using only a keyboard, then with a screen reader, then with reduced motion on, and confirm every beat's finding and number is available each way.

**Acceptance Scenarios**:

1. **Given** the device has reduced motion turned on, **When** the viewer moves through the story, **Then** each beat shows its final state without the route or counter animating, and all numbers are still shown.
2. **Given** a screen reader user, **When** they move through the page, **Then** each beat has a text equivalent that states its finding and drive time, and every map has alt text that states the headline finding.
3. **Given** a viewer who cannot tell the map's colors apart, **When** they read the statewide map, **Then** the drive-time bands are still distinguishable through labels, patterns, or direct annotation, not color alone.

---

### User Story 4 - Check the method and sources (Priority: P4)

A judge or a skeptical reader wants to know where the numbers come from. At the end of the story, or behind a clearly marked link on the page, they find each data source with its vintage and retrieval date, a plain-language description of how drive time was calculated and checked, the known limits, and how AI was used to make the piece.

**Why this priority**: Principle I requires sources and methods on the published page, and the rubric's top clarity score requires all sources to be cited. It does not change the message, so it comes after the experience itself.

**Independent Test**: Give the page to someone unfamiliar with the project and ask them to find the source of the clinic list, the year of the population data, and how drive time was calculated, without outside help.

**Acceptance Scenarios**:

1. **Given** a reader looking for sources, **When** they reach the sources section, **Then** every dataset used in the story is listed with its publisher, vintage, retrieval date, and a working link.
2. **Given** a reader looking for the method, **When** they read the method note, **Then** it states in plain language what counts as a memory clinic, where trips start, how drive time was calculated, and how it was checked against an independent mapping service.
3. **Given** a reader looking for limits, **When** they read the method note, **Then** it names which clinics are left out (for example, clinics outside the network or across the state line), that drive times are typical-conditions estimates, and that the caregiver is a composite.

---

### User Story 5 - Find your own town (Priority: P5)

After the statewide map, a viewer wants to know how their own place compares. They type the name of a Wisconsin city, village, or town and see the drive time from it to the nearest included memory clinic, which clinic that is, and where both sit on the statewide map.

**Why this priority**: The rubric's top scores for Creativity and Audience Insight ask a piece to spark reflection and let the viewer draw their own conclusions. Seeing their own place next to the Northwoods trip does that. It comes last because the headline and the story must work without it.

**Independent Test**: Search for five places, including a Northwoods town, a small city, a large city such as Madison, and a name shared by several towns, and confirm each result names the place and county, the clinic, and a drive time that matches the published data.

**Acceptance Scenarios**:

1. **Given** the viewer has reached the end of the story, **When** they type the start of a Wisconsin city, village, or town name, **Then** matching places are offered, each with its county.
2. **Given** the viewer picks a place, **When** the result shows, **Then** it states in words the place, its county, the nearest included clinic and its city, and the drive time, and the statewide map marks the place and that clinic.
3. **Given** a name shared by several places, such as a town name used in many counties, **When** the viewer types it, **Then** every match is offered with its county so the viewer can pick the right one.
4. **Given** a keyboard or screen reader user, **When** they use the finder, **Then** they can search, move through matches, pick one, and hear the result without a mouse.
5. **Given** a name that matches no Wisconsin place, **When** the viewer types it, **Then** the page says that no place matched, and suggests trying the city, village, or town the place belongs to.

---

### Edge Cases

- The viewer has reduced motion turned on, or the page's interactive features fail to load. The story still reads top to bottom as static beats with all numbers shown.
- The viewer is on a small phone screen or rotates the device mid-story. The first screen still shows the headline and drive-time sign, and beats re-lay out without losing place.
- The viewer scrolls very fast, jumps to the end, or scrolls backward. Each beat shows a correct, complete state for its position.
- The nearest clinic to a trip origin serves only a restricted population, such as the Green Bay VA Memory Assessment Clinic, which serves veterans. FR-006 excludes it, and the trip goes to the nearest public clinic.
- A clinic just across the state line, such as in Iron Mountain, Michigan, is closer to a Northwoods origin than any included clinic. FR-007 counts only network clinics, and the method note says such clinics exist.
- The clinic network list changes between analysis and publishing, for example if a clinic joins or leaves (the Rhinelander clinic is not on the current list).
- A census tract population center falls where routing cannot reach it, such as on water or far from a road.
- Two clinics are nearly tied for nearest. The story names one destination and the drive time is the shorter of the two.
- A viewer looks for an unincorporated community that is not a city, village, or town. The finder offers no match and suggests the town it belongs to.
- A city or village spans two counties. Each part is offered with its county.
- A place's center cannot be reached by road. The place is left out of the finder and counted in the method note.

## Requirements *(mandatory)*

### Functional Requirements

**Story and message**

- **FR-001**: The page MUST show, on the first screen before scrolling, one headline sentence about drive time to a memory clinic in Wisconsin's Northwoods, a drive-time sign for the Crandon-area trip (a highway-style guide sign naming the nearest clinic's city and the drive time), and a locator that places the Northwoods in Wisconsin.
- **FR-002**: The page MUST present the guided story as three beats in this order: the Crandon-area trip, the Madison comparison, and the statewide drive-time map.
- **FR-003**: In beat one, the route from the Crandon-area origin to the destination clinic MUST draw progressively, with a drive-time counter advancing in step and ending at the published drive time for that trip.
- **FR-004**: In beat two, the Madison trip's drive time MUST be shown so that it and the Crandon-area drive time can be read and compared at the same time.
- **FR-005**: In beat three, the statewide map MUST shade Wisconsin by drive-time band to the nearest included memory clinic, mark every included clinic, include a legend, and restate the headline.
- **FR-006**: Only clinics open to the general public count as included clinics, for both the beat-one trip and the statewide map. Clinics that serve a restricted population, such as the four VA memory clinics on the WAI list, MUST be excluded, and the method note MUST say so.
- **FR-007**: Included clinics are the WAI network memory clinics open to the general public, and only they count, in every county and across the state line alike. The headline and the method note MUST say the clinics are the state's network, and the method note MUST say that general neurology clinics, some of them closer, are not counted. The clinic rule MUST be stated on the page and applied the same way everywhere in the story. (Amended 2026-12-15: the earlier border check is retired.)
- **FR-008**: The caregiver and parent MUST be labeled on the page as a composite, and every trip MUST start at a public census tract population center. The page MUST NOT contain any real person's health information or home location.
- **FR-009**: The page MUST NOT recommend clinic locations, rank counties by need, or propose fixes.

**Accuracy and sources**

- **FR-010**: Every drive time shown on the page MUST come from the project's reproducible analysis, not from manual entry, and MUST be checked against an independent mapping service for the trips the story names.
- **FR-011**: The page MUST list every data source with its publisher, vintage, retrieval date, and a link, and MUST include a plain-language method note covering what counts as a memory clinic, where trips start, how drive time was estimated, how it was checked, and known limits.
- **FR-012**: Each data source's terms MUST permit public republishing of derived visualizations, with the terms recorded before publishing. A source whose terms do not permit it MUST be replaced or dropped.
- **FR-013**: The page MUST state how AI was used in making the entry.
- **FR-014**: The page MUST credit everyone who contributed as an author.

**Accessibility**

- **FR-015**: When reduced motion is turned on, the story MUST show each beat's final state without animation, with all numbers still shown.
- **FR-016**: Every beat MUST have a text equivalent that states its finding and drive time, and every map MUST have alt text that states the headline finding.
- **FR-017**: The drive-time bands MUST be distinguishable without relying on color alone, and the palette MUST remain distinguishable under common color-vision deficiencies.
- **FR-018**: All text MUST meet WCAG 2.2 AA contrast, and the whole story MUST be completable by keyboard alone.
- **FR-019**: The page MUST be usable on both phones and desktop screens, with the first-screen elements of FR-001 visible on each without scrolling.

**Contest delivery**

- **FR-020**: The page MUST be reachable at a public URL with no login, and MUST NOT offer a way to download the underlying data.
- **FR-021**: The submission MUST include a thumbnail image that is legible at thumbnail size, a title, and a description of 250 words or fewer, and MUST be submitted before 11:59 pm Wednesday, January 6, 2027.
- **FR-022**: Before submitting, the entry MUST be self-scored against the four BTAA rubric categories, with the scores and weakest area recorded in this feature folder.

**Find your town**

- **FR-023**: After the statewide beat, the page MUST let a viewer find any Wisconsin city, village, or town by name and see the drive time from that place to its nearest included clinic, the clinic's name and city, and the drive-time band. The clinic rule (FR-006, FR-007) and the drive-time method MUST be the same as the story's.
- **FR-024**: When more than one place matches, each match MUST show its county.
- **FR-025**: The search MUST run in the viewer's browser. What the viewer types MUST NOT be sent to any server or stored, and MUST NOT appear in the page address.
- **FR-026**: The finder MUST be usable by keyboard and screen reader, and MUST state its result in text as well as on the map.
- **FR-027**: The finder MUST NOT rank or compare places by need (FR-009), and MUST NOT change or slow the first screen (FR-001, SC-004).

**Consistency and depth**

- **FR-028**: The page MUST name the clinic rule where it is first used: the headline says "in the state's network", and the dek, legend, and finder intro name the Wisconsin Alzheimer's Institute network.
- **FR-029**: The finder intro and beat three MUST say that a general neurology clinic, in Wisconsin or across the state line, may be closer than the network clinic shown. (Revised 2026-12-15: the per-place border note is removed, because it named out-of-state clinics but not in-state ones.)
- **FR-030**: The legend MUST show, for each band, the number of people 65 and older in it, rounded to hundreds, and its 90-minute-or-more count MUST equal the count on the stat sign. A compact band key MUST also appear inside the statewide map.
- **FR-031**: Beats one to three MAY add, from the pipeline: the round trip, with the Wisconsin Alzheimer's Institute's advice to bring a companion and its note that results may come at a follow-up visit; the drive half of Wisconsinites 65 and older live within, statewide and in the Northwoods; and the share of residents 65 and older in the 90-minute-or-more band against the state. None of these may rank places by need (FR-009, FR-027).

**Motion and interaction (GSAP)**

- **FR-032**: Beat one's marker MUST move along the route in step with drive time, not distance, so the counter and the marker agree; marks at each half hour of driving MUST appear as the marker passes them. Route timing comes from the routing engine's per-maneuver times, scaled like every other trip.
- **FR-033**: Beat two MUST draw both trips from their starts at the same time scale, so the Madison trip finishes almost at once and is marked as arrived while the Crandon trip keeps driving. The ratio of the two durations MUST be the true ratio of the two trip times. The race MUST follow the reader's scroll, like the drive, and stop when the reader stops (amended T098).
- **FR-034**: The move from beat one to beat two MUST zoom out from the route to the whole state, and beat three MUST fill in the tracts band by band, lightest first. Neither MAY last more than about 1.5 seconds, since they do not follow the scroll (amended T098).
- **FR-035**: The "On the road" counter MUST enter as the first screen leaves, and at beat three it MUST shrink onto the map's Northwoods label and fade as that label appears (amended 2026-12-15, T097: flying to the stat sign at the lower left drew the eye away from the map); the stat sign's number MUST count up to its value when it comes into view. The finder's sign MUST rise from the search field after a pick.
- **FR-036**: The legend's bars MUST grow and their counts MUST count up when the legend comes into view. The first screen MUST NOT animate, so the headline is readable at once (FR-001, SC-001).
- **FR-037**: After a finder pick, the map MUST zoom to the place and its clinic and draw the road between them (FR-045), and the sign's minutes MUST roll to their value. Amended in T107: it drew a dashed straight line labeled as not the road, which remains only as the fallback.
- **FR-048**: The page MUST give the state map's content as text: a table of every county with its people 65 and older, their median drive, and the share 90 minutes or more away, and a list of every memory clinic the map marks. Both MUST come from the same data as the map, and neither may offer a download (FR-020).
- **FR-047**: Below 761 px wide, the map MUST sit in a panel across the top of the screen, and the story cards of the trip, Madison, and state steps MUST scroll in the space below it and pass under it, never over it. The finder card MAY cover the lower part of the map, with the picked place and its clinic drawn above the card (FR-037).
- **FR-046**: Every drive time MUST start from a road of residential class or higher, never from the lowest class (driveways, service and some forest roads). A finder place's minutes MUST be the drive time of the road route the map draws for it, so the sign and the road agree. Hand checks of finder places MUST be recomputed on every build; at least 5 MUST fall within the SC-002 tolerance (SC-008), and any that do not MUST be named, with both times, in the method note.
- **FR-045**: After a finder pick, the map MUST draw the road route from the place to its clinic, from the same routing source and the same place and clinic points as its drive time, drawing in at the pace of the drive (at once under reduced motion), and the framing MUST take in the whole route. Routes ship one small file per place, fetched only on a pick, so the first load is unchanged. A route that cannot be loaded, or that is not for the picked place, MUST fall back to the dashed straight line labeled "Straight line, not the road". Route shapes carry no numbers the page shows; the minutes still come from `places.json`.
- **FR-038**: Every animation MUST end in the same state the page shows without it. With reduced motion requested, the page MUST show each end state at once (FR-015). Screen readers MUST get final values only, never intermediate ones. The animation library MUST load after the first screen and MUST NOT slow it (SC-004).
- **FR-039**: Any part of a beat that plays over time MUST either follow the reader's scroll or finish within about 1.5 seconds, so the map is never far ahead of or behind the reader. A keyboard user who moves focus to a scroll-played step MUST see it play to the end on its own (FR-018).
- **FR-040**: The drive's text MUST NOT stay still for more than about 0.6 of a screen of scrolling, and a status line under it MUST say when the trip is under way and when it has arrived, ending with a prompt to keep scrolling.
- **FR-041**: On wide screens, the step whose text matches the map MUST be marked with a red rule, and the other steps' text MUST fade to a gray that still meets WCAG 2.2 AA contrast (FR-018). The map MUST switch beats as the old step's text leaves and the new step's text reaches the middle of the screen.
- **FR-042**: A progress marker beside the map MUST show the story's four stops (the trip, Madison, the state, your town), mark the current one, and fill the line after it as the drive and the race play. It is a visual aid only; the steps' headings carry the same structure for screen readers.
- **FR-044**: Each guide sign MUST stand on posts that fade out toward the ground: two under the large first-screen sign, one under each smaller sign. The posts are decoration only, never announced by screen readers, and take up layout space so they never cover the content below.
- **FR-043**: The page MUST lay out without sideways scrolling, without the first-screen sign covering the headline, and with map labels inside the map and clear of each other and of the counter, progress marker, and band key, in windows from 320 by 568 to 3440 by 1440, portrait and landscape. The first screen MUST be measured once drawn and on every resize, and scaled down only as far as needed to fit one screen, but not below 60% (FR-001, FR-019). The map MUST measure what is drawn over it on every render and keep its drawing and labels clear of it.

### Key Entities

- **Memory clinic**: A place that offers memory diagnostic care, with a name, address, map location, the network it belongs to, and who it serves (for example, open to the public or veterans only).
- **Trip origin**: A census tract population center, with its county and 2020 population. Represents where people live without pointing to any home.
- **Trip**: A drive from one origin to its nearest included clinic, with an estimated drive time and, for named trips, an independent check.
- **Drive-time band**: A range of drive time used to shade the statewide map, such as under 30 minutes, 30 to under 60 minutes, 60 to under 90 minutes, and over 90 minutes.
- **Northwoods**: The named region in the headline, defined as a stated set of counties.
- **Composite caregiver**: A labeled, fictional adult child and parent used to tell the beat-one trip. Has no real-world counterpart.
- **Source record**: A dataset used in the story, with publisher, vintage, retrieval date, link, and reuse terms.
- **Place**: A Wisconsin city, village, or town that a viewer can find by name, with its county, a map point at its center, and a trip to its nearest included clinic.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At least 4 of 5 people who have never seen the piece can state the headline finding after 10 seconds on the first screen, before scrolling.
- **SC-002**: For every trip the story names, the published drive time is within 10 minutes or 10 percent, whichever is larger, of an independent mapping service's typical drive time for the same origin and destination.
- **SC-003**: A viewer can move through all three beats in under 2 minutes at a comfortable reading pace.
- **SC-004**: The first screen is readable within 3 seconds of opening the link on a typical home connection, on both a phone and a laptop.
- **SC-005**: A keyboard-only user, a screen reader user, and a reduced-motion user can each reach every beat's finding and drive time.
- **SC-006**: Every factual claim and number on the page is re-checked against its source before publishing, with zero unverified claims remaining.
- **SC-007**: The entry is submitted before the deadline with the thumbnail, title, description of 250 words or fewer, and a no-login public URL.
- **SC-008**: For at least 5 places checked by hand across rural, small-city, and urban Wisconsin, the finder's drive time is within the SC-002 tolerance of an independent mapping service's typical drive time.

## Assumptions

- The audience is the general public and contest judges (campus faculty, staff, and leadership), not clinicians. Plain language throughout.
- "Northwoods" means Florence, Forest, Vilas, and Oneida counties, the four where the rough check found the longest drives (1 hr 44 min to 1 hr 56 min by Google Maps). The page names these counties in the method note. Langlade (about 1 hr 27 min) is shown on the map but not named in the headline.
- The beat-one origin is the population center of the most populous census tract in Forest County, about 3 miles from Crandon. It was checked at 1 hr 56 min by Google Maps to the Green Bay VA clinic, which FR-006 now excludes. The destination becomes the nearest public clinic, likely Prevea Health Clinic in Green Bay, and that drive time needs a new check.
- The beat-two Madison comparison uses the population center of a Madison census tract and its nearest included clinic.
- Drive time means typical driving conditions with no traffic or weather adjustment, which the method note states.
- Trip origins are 2020 census tract population centers. Population weighting for the statewide map uses people 65 and older where counts are available, and otherwise total population, as stated in the method note.
- County Alzheimer's prevalence (Alzheimer's Association, 2020 estimates) appears only as context, if at all. The story's claim is about distance, not rates.
- The Neighborhood Atlas ADI is not used.
- "Find your town" was added by the 2026-12-14 amendment (User Story 5). Places are Wisconsin's cities, villages, and towns as the 2020 Census defines them (county subdivisions), which together cover the whole state. A place's trip starts at the Census internal point, a geographic center rather than a population center, and the method note says so. Unincorporated communities are found through the town they belong to.
- The UW-Madison challenge allows a new visualization for the faculty/staff competition, and DAPIR confirmed that Dave may enter.
- Depends on: the WAI memory clinic network list, Census 2020 tract population centers, and an independent mapping service for checks. The reuse terms for the WAI list and the Alzheimer's Association estimates are not yet confirmed (FR-012).
