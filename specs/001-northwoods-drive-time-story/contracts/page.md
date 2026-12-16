# Contract: what the public page shows and does

This is the viewer-facing interface. Each item maps to a spec requirement and is checked in [quickstart.md](../quickstart.md).

## First screen, before any scrolling (FR-001, FR-019)

At 1366 by 768 on a laptop and 390 by 844 on a phone, and at any window from 320 by 568 to 3440 by 1440 (FR-043), all of these are visible with no scrolling:

1. The headline from `story.json`, as the page's main heading.
2. The beat-one sign, a highway-style guide sign naming the beat-one clinic's city and showing the beat-one `minutes` as hours and minutes.
3. A Wisconsin locator with the Northwoods marked.

## Story beats (FR-002 to FR-005)

| Beat | Enters when | Shows | Ends with |
|---|---|---|---|
| 1 | Its step reaches the middle of the screen | Route draws from origin to clinic as the "On the road" counter advances in step with scroll progress. The marker moves by drive time, not distance, and a mark appears at each half hour it passes, except within 10 minutes of arrival (FR-032) | Full route, the half-hour marks, and the final `minutes` |
| 2 | Its step reaches the middle of the screen | Coming from beat 1, the map zooms out to the state in 0.6 s, then both trips draw from their starts on one clock that follows the scroll: the Crandon trip finishes at 70% of the step, and the Madison trip in its true share of that, after which its chip reads "arrived" (FR-033, FR-034, FR-039) | Both full routes and both times on screen |
| 3 | Its step reaches the middle of the screen | Statewide tract map by band with a compact band key, included clinics, legend with people 65 and older per band, headline, count of people 65 and older in the 90-minute-or-more band, and the note that only network clinics count. Coming from beat 2, the bands fill in lightest first, and the counter shrinks onto the map's Northwoods label and fades as that label appears (FR-034, FR-035) | Full map |

- Scrolling back re-enters each beat in its correct state, with no zoom or fill; the drive and the race follow the scroll in either direction (spec Story 2, scenario 4).
- Scrolling to another step during a zoom, race, or fill stops it; the new beat then enters as the table says.
- The composite label is visible whenever the caregiver is named (FR-008).

## Wayfinding (FR-039 to FR-042)

- Each step's box runs from the middle of the gap above its text to the middle of the gap below, so the map switches as one step's text leaves and the next arrives. On wide screens the active step has a red rule beside its text, and the other steps' text is gray #646e69 (4.6 to 1 on the page ground).
- The drive step is 105svh tall; its text holds still for about half a screen. Under it, a status line (hidden from screen readers, which hear the step text and map description) reads "On the way to Green Bay", then "Arrived in Green Bay. Keep scrolling."
- Under the map, a marker shows four stops: The trip, Madison, The state, Your town. The current stop is red, earlier stops are filled, and the line after the current stop fills with the drive or the race. On phones it sits at the top left and names only the current stop. It is inside the map graphic, which screen readers skip.
- Keyboard focus on the drive or the race step plays it to the end, over 4 s and 2.5 s.

## Layout that adapts to the window (FR-043)

- The text column takes at most 40% of the width (between 17rem and 30rem), and the map takes the rest. Below 761 px the phone layout applies: the map is a panel across the top 56% of the screen, and each step is a card that scrolls in the space below it and slides under the map (FR-047, T112). On phones a step starts when its top reaches 80% of the way down the screen, not halfway. The finder card rides over the lower map, as below.
- Between 761 and 900 px wide the first screen stacks: headline, sign, then locator.
- Once the first screen is drawn, after the font loads, and on every resize, the page measures it. If it runs past one screen, the headline, sign, and locator scale down in steps of 4% until it fits, but not below 60%.
- The progress marker names every stop when the map is wider than 540 px, only the current stop when narrower, and shows dots only at 360 px or narrower. The legend shrinks its swatches and wraps band names at 360 px or narrower. Both respond to their own width, not the window's.
- On every render the map measures the progress marker, the counter, and the band key. A marker across the top of the map pushes the drawing down below it, and each label moves clear of these and of labels already placed.

## Reduced motion and no-script (FR-015)

- With `prefers-reduced-motion: reduce`, each beat shows its end state on entry. Nothing animates: no zoom, race, fill, count-up, or rising sign (FR-038).
- Motion uses GSAP core (3.15.1), loaded as its own file with the map files, after the first screen is drawn. If it fails to load, the page shows end states as with reduced motion. The first screen never animates (FR-036).
- Numbers that count up (the stat sign, the legend counts, the finder sign's minutes) hide their moving digits from screen readers, which read the final value from hidden text (FR-038).
- If scripts fail to load, the page still reads top to bottom: headline, three beats as static images with text, method, and sources.

## Text equivalents and labels (FR-016, FR-017, FR-018)

- Each beat has visible or screen-reader text stating its finding and minutes, taken from `story.json`.
- Each map has alt text that states the headline finding.
- Bands carry direct labels on the map and in the legend, so color is not the only channel.
- Every control and step is reachable and operable by keyboard. Focus is visible.

## Find your town (FR-023 to FR-027)

A fourth story step after the statewide map holds a labeled search box. Typing offers matching places, each with its county. Picking one marks the place and its clinic on the statewide map, shows a sign with the clinic's city and the place's minutes, and states in a sentence the place, county, clinic, city, and drive time, in a live region. Everything runs in the browser: nothing typed is sent anywhere or put in the address. With no match, the page says so and suggests the town the place belongs to.

On a phone the finder card sits at the bottom of the screen and the statewide map is drawn in the space above it, so the marked place and clinic are not covered. After a pick, the heading and intro leave the screen (screen readers still reach them) and the page scrolls the card's bottom edge to the bottom of the screen. Focus stays in the search box (T077).

After a pick, the map zooms to the place, its clinic, and the road between them, and the road draws in at the pace of the drive (FR-045). If the road route cannot be loaded, a dashed straight line labeled "Straight line, not the road" grows between them instead. The sign rises from the search box, and its minutes roll up to the drive time (FR-037). On a phone the zoom fits the space above the card.

The finder intro says a general neurology clinic, in Wisconsin or across the state line, may be closer than the network clinic shown (FR-029, T086). The finder map keeps its full colors (T080).

## Method, sources, credits (FR-009, FR-011, FR-013, FR-014)

After beat three, in this order: a plain-language method note, the sources list from `sources.json`, the OpenStreetMap attribution, the AI-use statement, and author credits. The credits also name the libraries the page ships (D3, TopoJSON, Scrollama, GSAP) and its typeface (Overpass), and link to `licenses.txt`, which the build writes from each bundled dependency's license (T109). After the sources, "The map as text" holds two closed disclosure sections: a table of drive time by county from `story.json` `counties`, and the list of memory clinics on the map. A link at the end of the state step opens the table (T113, FR-048). Neither section offers a download (FR-020). No recommendations or need rankings appear anywhere.

## Not on the page (FR-009, FR-020)

- No data download link or button.
- No login, cookie banner, or third-party tracker.
- No ranking or comparison of places by need.
