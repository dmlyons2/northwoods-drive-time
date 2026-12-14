# Feature Specification: Northwoods memory clinic drive-time story

**Feature Branch**: `001-northwoods-drive-time-story`

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "Northwoods memory clinic drive-time story: an entry for UW-Madison Bucky's Data Viz Challenge 2027 (faculty/staff), due 11:59 pm Wednesday, January 6, 2027. Source brief: specs/ideas/rural-dementia-drive-time.md." The full description, with the problem, slice, non-goals, and success test, is in the brief.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Get the headline from the first screen (Priority: P1)

A person opens the entry's public link, for example a judge, a voter during BTAA Love Data Week, or someone who sees it shared. Before scrolling, they see one headline about the Northwoods, a clock showing the drive time from near Crandon to the nearest memory clinic, and enough of the map to place it in Wisconsin. Within about 10 seconds they can say the finding in one sentence.

**Why this priority**: This is the success test from the brief and Principle III of the constitution. A viewer who never scrolls still leaves with the message.

**Independent Test**: Show only the first screen to someone who has not seen the piece. Hide it after 10 seconds and ask them to state the finding.

**Acceptance Scenarios**:

1. **Given** a first-time viewer on a laptop, **When** the page finishes loading and they have not scrolled, **Then** the headline, the Crandon drive-time clock, and a Wisconsin locator are all visible without scrolling.
2. **Given** a first-time viewer on a phone in portrait orientation, **When** the page loads, **Then** the same three elements are visible without scrolling and the headline text is legible.
3. **Given** a viewer who looked at the first screen for 10 seconds, **When** asked what the piece says, **Then** they state that the nearest memory clinic is close to two hours away for people in Wisconsin's Northwoods, or an equivalent.

---

### User Story 2 - Feel the trip through the guided story (Priority: P2)

A viewer scrolls and the story unfolds in three beats. First, a composite caregiver drives a parent from near Crandon (Forest County) to the nearest memory clinic. The route draws on the map while a clock runs to close to two hours. Second, a comparison shows the same kind of trip from Madison taking minutes. Third, the view pulls back to a statewide map shaded by drive time to the nearest clinic, with clinics marked and the Northwoods headline restated.

**Why this priority**: The guided story is what lifts the piece above a standard shaded map on the creativity criterion, and it turns a number into an experience. It depends on Story 1's headline being right, so it comes second.

**Independent Test**: Scroll from top to bottom and confirm each beat appears in order, the trip clock ends at the published drive time, and the statewide map matches the published data.

**Acceptance Scenarios**:

1. **Given** the viewer is past the first screen, **When** they scroll into beat one, **Then** the route from the Crandon-area origin to the destination clinic draws progressively and the clock advances in step until it shows the published drive time.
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

1. **Given** the device has reduced motion turned on, **When** the viewer moves through the story, **Then** each beat shows its final state without the route or clock animating, and all numbers are still shown.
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

### Edge Cases

- The viewer has reduced motion turned on, or the page's interactive features fail to load. The story still reads top to bottom as static beats with all numbers shown.
- The viewer is on a small phone screen or rotates the device mid-story. The first screen still shows the headline and clock, and beats re-lay out without losing place.
- The viewer scrolls very fast, jumps to the end, or scrolls backward. Each beat shows a correct, complete state for its position.
- The nearest clinic to a trip origin serves only a restricted population, such as the Green Bay VA Memory Assessment Clinic, which serves veterans. FR-006 excludes it, and the trip goes to the nearest public clinic.
- A memory clinic just across the state line, such as in Iron Mountain, Michigan, is closer to a Northwoods origin than any included clinic. FR-007 drops that county from the headline.
- The clinic network list changes between analysis and publishing, for example if a clinic joins or leaves (the Rhinelander clinic is not on the current list).
- A census tract population center falls where routing cannot reach it, such as on water or far from a road.
- Two clinics are nearly tied for nearest. The story names one destination and the drive time is the shorter of the two.

## Requirements *(mandatory)*

### Functional Requirements

**Story and message**

- **FR-001**: The page MUST show, on the first screen before scrolling, one headline sentence about drive time to a memory clinic in Wisconsin's Northwoods, a drive-time clock for the Crandon-area trip, and a locator that places the Northwoods in Wisconsin.
- **FR-002**: The page MUST present the guided story as three beats in this order: the Crandon-area trip, the Madison comparison, and the statewide drive-time map.
- **FR-003**: In beat one, the route from the Crandon-area origin to the destination clinic MUST draw progressively, with a clock advancing in step and ending at the published drive time for that trip.
- **FR-004**: In beat two, the Madison trip's drive time MUST be shown so that it and the Crandon-area drive time can be read and compared at the same time.
- **FR-005**: In beat three, the statewide map MUST shade Wisconsin by drive-time band to the nearest included memory clinic, mark every included clinic, include a legend, and restate the headline.
- **FR-006**: Only clinics open to the general public count as included clinics, for both the beat-one trip and the statewide map. Clinics that serve a restricted population, such as the four VA memory clinics on the WAI list, MUST be excluded, and the method note MUST say so.
- **FR-007**: Included clinics are the WAI network memory clinics open to the general public. Before publishing, memory clinics just across the state line in Michigan and Minnesota MUST be checked for any that are closer to a Northwoods origin than the nearest included clinic. A county with a closer out-of-state clinic MUST be dropped from the headline and named in the method note. The clinic rule MUST be stated on the page and applied the same way everywhere in the story.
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

### Key Entities

- **Memory clinic**: A place that offers memory diagnostic care, with a name, address, map location, the network it belongs to, and who it serves (for example, open to the public or veterans only).
- **Trip origin**: A census tract population center, with its county and 2020 population. Represents where people live without pointing to any home.
- **Trip**: A drive from one origin to its nearest included clinic, with an estimated drive time and, for named trips, an independent check.
- **Drive-time band**: A range of drive time used to shade the statewide map, such as under 30 minutes, 30 to 60 minutes, 60 to 90 minutes, and over 90 minutes.
- **Northwoods**: The named region in the headline, defined as a stated set of counties.
- **Composite caregiver**: A labeled, fictional adult child and parent used to tell the beat-one trip. Has no real-world counterpart.
- **Source record**: A dataset used in the story, with publisher, vintage, retrieval date, link, and reuse terms.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At least 4 of 5 people who have never seen the piece can state the headline finding after 10 seconds on the first screen, before scrolling.
- **SC-002**: For every trip the story names, the published drive time is within 10 minutes or 10 percent, whichever is larger, of an independent mapping service's typical drive time for the same origin and destination.
- **SC-003**: A viewer can move through all three beats in under 2 minutes at a comfortable reading pace.
- **SC-004**: The first screen is readable within 3 seconds of opening the link on a typical home connection, on both a phone and a laptop.
- **SC-005**: A keyboard-only user, a screen reader user, and a reduced-motion user can each reach every beat's finding and drive time.
- **SC-006**: Every factual claim and number on the page is re-checked against its source before publishing, with zero unverified claims remaining.
- **SC-007**: The entry is submitted before the deadline with the thumbnail, title, description of 250 words or fewer, and a no-login public URL.

## Assumptions

- The audience is the general public and contest judges (campus faculty, staff, and leadership), not clinicians. Plain language throughout.
- "Northwoods" means Florence, Forest, Vilas, and Oneida counties, the four where the rough check found the longest drives (1 hr 44 min to 1 hr 56 min by Google Maps). The page names these counties in the method note. Langlade (about 1 hr 27 min) is shown on the map but not named in the headline.
- The beat-one origin is the population center of the most populous census tract in Forest County, about 3 miles from Crandon. It was checked at 1 hr 56 min by Google Maps to the Green Bay VA clinic, which FR-006 now excludes. The destination becomes the nearest public clinic, likely Prevea Health Clinic in Green Bay, and that drive time needs a new check.
- The beat-two Madison comparison uses the population center of a Madison census tract and its nearest included clinic.
- Drive time means typical driving conditions with no traffic or weather adjustment, which the method note states.
- Trip origins are 2020 census tract population centers. Population weighting for the statewide map uses people 65 and older where counts are available, and otherwise total population, as stated in the method note.
- County Alzheimer's prevalence (Alzheimer's Association, 2020 estimates) appears only as context, if at all. The story's claim is about distance, not rates.
- The Neighborhood Atlas ADI is not used.
- "Find your town" is out of scope for this version and may be added later only by amending this spec.
- The UW-Madison challenge allows a new visualization for the faculty/staff competition, and DAPIR confirmed that Dave may enter.
- Depends on: the WAI memory clinic network list, Census 2020 tract population centers, and an independent mapping service for checks. The reuse terms for the WAI list and the Alzheimer's Association estimates are not yet confirmed (FR-012).
