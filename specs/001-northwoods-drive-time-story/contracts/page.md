# Contract: what the public page shows and does

This is the viewer-facing interface. Each item maps to a spec requirement and is checked in [quickstart.md](../quickstart.md).

## First screen, before any scrolling (FR-001, FR-019)

At 1366 by 768 on a laptop and 390 by 844 on a phone, all of these are visible with no scrolling:

1. The headline from `story.json`, as the page's main heading.
2. The beat-one sign, a highway-style guide sign naming the beat-one clinic's city and showing the beat-one `minutes` as hours and minutes.
3. A Wisconsin locator with the Northwoods marked.

## Story beats (FR-002 to FR-005)

| Beat | Enters when | Shows | Ends with |
|---|---|---|---|
| 1 | Its step reaches the trigger line | Route draws from origin to clinic as the "On the road" counter advances in step with scroll progress | Full route and the final `minutes` |
| 2 | Its step reaches the trigger line | The Madison trip, with both trip times readable together | Both times on screen |
| 3 | Its step reaches the trigger line | Statewide tract map by band with a compact band key, included clinics, legend with people 65 and older per band, headline, count of people 65 and older in the 90-minute-or-more band, and the border caveat | Full map |

- Scrolling back re-enters each beat in its correct state (spec Story 2, scenario 4).
- The composite label is visible whenever the caregiver is named (FR-008).

## Reduced motion and no-script (FR-015)

- With `prefers-reduced-motion: reduce`, each beat shows its end state on entry. Nothing animates.
- If scripts fail to load, the page still reads top to bottom: headline, three beats as static images with text, method, and sources.

## Text equivalents and labels (FR-016, FR-017, FR-018)

- Each beat has visible or screen-reader text stating its finding and minutes, taken from `story.json`.
- Each map has alt text that states the headline finding.
- Bands carry direct labels on the map and in the legend, so color is not the only channel.
- Every control and step is reachable and operable by keyboard. Focus is visible.

## Find your town (FR-023 to FR-027)

A fourth story step after the statewide map holds a labeled search box. Typing offers matching places, each with its county. Picking one marks the place and its clinic on the statewide map, shows a sign with the clinic's city and the place's minutes, and states in a sentence the place, county, clinic, city, and drive time, in a live region. Everything runs in the browser: nothing typed is sent anywhere or put in the address. With no match, the page says so and suggests the town the place belongs to.

On a phone the finder card sits at the bottom of the screen and the statewide map is drawn in the space above it, so the marked place and clinic are not covered. After a pick, the heading and intro leave the screen (screen readers still reach them) and the page scrolls the card's bottom edge to the bottom of the screen. Focus stays in the search box (T077).

Where a checked clinic across the state line is closer, a note under the sign names that clinic, its city and state, and its drive time, and the result sentence carries the same text (FR-029, T078). The finder map keeps its full colors (T080).

## Method, sources, credits (FR-009, FR-011, FR-013, FR-014)

After beat three, in this order: a plain-language method note, the sources list from `sources.json`, the OpenStreetMap attribution, the AI-use statement, and author credits. No recommendations or need rankings appear anywhere.

## Not on the page (FR-009, FR-020)

- No data download link or button.
- No login, cookie banner, or third-party tracker.
- No ranking or comparison of places by need.
