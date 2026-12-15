# Research: Northwoods memory clinic drive-time story

Phase 0 output for [plan.md](plan.md). Each entry records a decision, why, and what else was considered.

## R1. Drive-time engine

- **Decision**: Valhalla, `auto` costing, through the public FOSSGIS server (valhalla1.openstreetmap.de), for both the statewide matrix and the named-trip routes. Cache every response under `data/raw/valhalla/` with its request and retrieval date. If the public server throttles or refuses the matrix batches, run the same Valhalla version locally from Geofabrik extracts for Wisconsin, Michigan, and Minnesota.
- **Rationale**: In the 8-trip check (`data/interim/validation_results.csv`), Valhalla was closest to Google Maps: 1.10 times Google on rural trips, against 1.34 for the public OSRM server. Valhalla's `/sources_to_targets` returns a time and distance matrix, and `/route` returns the route shape that beat one draws.
- **Alternatives considered**: OSRM public server (overstates rural times by about a third). Google Maps for everything (terms do not allow storing and republishing results at this volume; used only as the independent check). Straight-line distance (misleading in lake and forest country, which breaks Principle I).
- **Risk**: The Valhalla docs do not state rate or size limits for the public server. Batches stay small (about 20 origins against all clinics per request) and are cached, so a rerun does not hit the server again.

- **Amendment (2026-12-15, T108)**: Each trip's start now carries the location filter `search_filter: {min_road_class: "residential"}`. Without it, Valhalla could snap a start to the lowest road class and price it near walking pace: Ackley to Marshfield read 140 minutes against Google's 78, 56 of them on 7.5 km of Pine River Road. The `exclude_unpaved` costing option did not change that route. With the filter, three calibration trips moved toward Google (Florence 120 to 106 against 107, Portage 50 to 47 against 46, Burnett 81 to 73 against 66) and the rest held within 2 minutes. A sample of 313 published trips re-asked as single routes matched the batch matrix within half a minute for 306, with one tract changing band (64 to 59 minutes); tracts stay on the matrix, and finder places now take their route's own time.

## R2. Calibration and the independent check

- **Decision**: Grow the Google Maps check from 8 trips to about 20, covering rural, small-city, and urban origins. Fit one scale factor (Google time divided by Valhalla time) on those trips and apply it to every drive time shown. Report the factor and the per-trip error in the method note. Named trips must pass SC-002: within 10 minutes or 10 percent, whichever is larger.
- **Rationale**: Raw Valhalla times miss SC-002 for Florence (128 versus 107 minutes). A single factor, stated in plain language, is easy to explain and to check. The checks are made by hand in a browser and recorded in `data/interim/`, so the published numbers still come from the script (Principle V), and Google serves only as a check.
- **Amendment (2026-12-15, T108)**: After the road-class filter (R1), the factor moved from 0.9336 to 0.9465 and the largest calibration-trip error fell from 14.9 to 9.8 minutes; all 22 trips pass SC-002. Ackley joined the finder's hand checks at 78 minutes in Google Maps and reads 88, just outside SC-002; the method note names it (FR-046).
- **Alternatives considered**: Separate rural and urban factors (more fitting, harder to explain, little gain at about 20 trips). No calibration (fails SC-002).

## R3. Clinic set

- **Decision** (the border check in this decision was retired on 2026-12-15; see "Ironwood test and decision" below): Start from the parsed WAI list (`data/interim/wai_clinics_geocoded.csv`). Add an `access` field and exclude the 4 VA clinics (FR-006). Search by hand for memory clinics within about 2 hours of the Wisconsin border in Michigan's Upper Peninsula and northeastern Minnesota. Record each candidate with its source URL in a tracked border-clinic file. Any border clinic that beats the nearest WAI public clinic for a Northwoods origin drops that county from the headline (FR-007).
- **Rationale**: This follows Dave's decisions on FR-006 and FR-007 (2026-12-14). The WAI list is the only statewide public list. The border check protects the headline without building a multi-state list.
- **Alternatives considered**: Listed in the spec's clarification options.
- **Michigan follow-up (2026-12-14, T083)**: A second hand search covered Iron Mountain, Kingsford, Iron River, Ironwood, Menominee, and Escanaba. Marshfield Medical Center-Dickinson lists no neurology, geriatric, or memory service on its location pages. Aspirus Iron River lists only neurological surgery and psychiatry. Menominee has primary care only. Two candidates rest on weaker evidence than the recorded rows and were not added, pending Dave (T084):
  - Emplify Health Escanaba Specialty Clinic (Neurology), 126 South 25th Street, Escanaba: its neurology provider's profile lists Alzheimer's disease as a clinical interest (https://care.bellin.org/provider/clarice-j-la-porte/4824505). The location page has no dementia wording.
  - Aspirus Ironwood Clinic (Neurology), N10565 Grand View Lane, Ironwood: the clinic page lists neurology, and the system neurology page lists memory disorders and cognitive changes (https://www.aspirus.org/neurology), but names no location. This is the same kind of evidence as the Essentia Miller Hill row.
  - Near misses: Emplify Health Iron Mountain Neurology and OSF Medical Group Neurology, Escanaba, list neurology with no dementia wording on pages that could be read.
- **Ironwood test and decision (2026-12-15, T084, T086)**: A scratch build with Aspirus Ironwood added emptied the Northwoods list: Ironwood was closer by Valhalla for the most populous tract of Forest, Vilas, and Oneida, and Florence was already out because of UP Health System Marquette (files restored afterwards). A Google Maps check that day, "Leave now", from each county's most populous tract: Vilas 1 hr 10 min to Ironwood against 1 hr 51 min to Ashland; Oneida 1 hr 38 min to Ironwood against 1 hr 43 min to Marshfield (traffic noted on the Marshfield route); Forest 2 hr 11 min to Ironwood (traffic noted) against 1 hr 57 min to Green Bay.
  - Dave chose public pages over a phone call, and approved a written standard: a clinic counts if it lists neurology, neuropsychology, or memory care at its location and its own or its health system's page says that service evaluates or treats dementia or memory problems. Under that standard, read in Chrome on 2026-12-15, Iron Mountain now qualifies, unlike under the 2026-12-14 page-only check above: the Aspirus neurology page lists "Memory disorders and cognitive changes" (https://www.aspirus.org/neurology), and the Aspirus Ironwood Clinic page lists neurology. Bellin's neurology page lists dementia and says its neurologists diagnose and treat Alzheimer's disease (https://bellin.org/services/neuroscience/neurology); the Emplify Health Iron Mountain East and Escanaba Specialty clinic pages list neurology. No OSF page found says its neurology service evaluates dementia.
  - The same Aspirus evidence covers Aspirus Rhinelander Clinic, North Shore Drive, inside the Northwoods, whose page lists neurology (https://locations.aspirus.org/wi/rhinelander/2251-north-shore-drive/primary-care-clinics). A rule that counts general neurology across the state line but not in Rhinelander is uneven, and one that counts it in both voids the headline.
  - **Decision (Dave, 2026-12-15)**: count only WAI network clinics everywhere, retire the border check, and say in the headline that the clinics are the state's network. The method note names general neurology clinics in Rhinelander, Ironwood, and Duluth that are not counted.

## R4. Statewide map unit and bands

- **Decision**: Shade 2020 census tracts by the calibrated drive time from each tract's population center to its nearest included clinic, in four bands: under 30 minutes, 30 to 60, 60 to 90, and 90 or more. Annotate beat three with the number of people 65 and older in the 90-or-more band.
- **Rationale**: Tract population centers are already the story's trip origins, so the map and the trips follow one rule. Shading by where people live is more honest than isochrones, which shade empty forest the same as towns.
- **Alternatives considered**: Isochrone bands from each clinic (familiar drive-time look, but they describe land, not people). County shading (too coarse; hides the Northwoods gradient).

## R5. Population 65 and older

- **Decision**: Tract counts of people 65 and older from the 2020 Census Demographic and Housing Characteristics file, table P12 (male and female age groups 65 and over). Fetch through the Census API with a free key. If the key is not available in time, use the Census bulk DHC files, which need no key.
- **Rationale**: Public domain, tract level, and the same 2020 vintage as the population centers.
- **Alternatives considered**: American Community Survey 5-year estimates (margins of error at tract level for small rural tracts). Total population (does not match the story's subject).

## R6. Prevalence data

- **Decision**: Do not show county Alzheimer's prevalence in this version.
- **Rationale**: The spec treats it as optional context, the story's claim is about distance, and dropping it removes an unconfirmed reuse term (Alzheimer's Association) from FR-012.
- **Alternatives considered**: One cited line of context in the method note. Can be added by amending the spec if the reuse terms are confirmed.

## R7. Front end

- **Decision**: A static single-page site with no server. D3 for the map and route drawing, Scrollama for scroll steps (its `onStepProgress` callback drives the route and clock in step), and Vite to build. Map shapes come from Census cartographic boundary files, simplified to TopoJSON at build time.
- **Rationale**: Full control over the first screen and the reduced-motion path, and no basemap tiles, API keys, or third-party trackers. A static site is easy to host with no login.
- **Alternatives considered**: ArcGIS StoryMaps (fast, but looks like every StoryMap and limits control of the first screen and the reduced-motion path). Flourish scrolly stories (hosted, but template look and download settings to manage). MapLibre with vector tiles (needs tile hosting and adds weight for a story that needs no panning).

- **Motion (2026-12-15, FR-032 to FR-038)**: GSAP core 3.15.1, under its Standard No-Charge License (read 2026-12-15), which allows use on any website without attribution. Scrollama keeps driving the steps; GSAP only tweens between states, so ScrollTrigger would have been a second scroll system. Scroll progress reaches the drive through a short eased tween so the marker glides. The finder's straight line grows with an attribute tween, so DrawSVGPlugin and Flip were not needed. Zooms draw the map at the new framing, then ease one SVG group from the old framing to it, with lines kept at their width.

## R8. Data downloads disabled

- **Decision**: The page offers no download control. It ships only the aggregated, rounded data the browser needs to draw the story.
- **Rationale**: The BTAA rule targets tools that expose a download button, such as Tableau Public. Any web page must send its drawing data to the browser, so the rule is met by offering no download feature and no raw records.

## R9. Hosting

- **Decision**: GitHub Pages, serving the built site from a public repository. Confirm the account and repository with Dave before the first deploy, because publishing is an outward action.
- **Rationale**: Free, no login for viewers, and a stable URL through Love Data Week. The repo holds only public data.
- **Alternatives considered**: UW-hosted pages (worth asking DAPIR, but the timeline is short). Netlify (also fine; one more account).

## R10. Attribution and reuse terms

- **Decision**: Record terms per source before publishing:

  | Source | Terms | Page obligation |
  |---|---|---|
  | Census 2020 population centers, DHC, cartographic boundaries | US government work, public domain | Cite with vintage and retrieval date |
  | OpenStreetMap (through Valhalla) | Open Database License | Show "© OpenStreetMap contributors" with a link |
  | WAI memory clinic network list | Not stated on the page | Cite the list. Ask WAI to confirm, alongside the Rhinelander question already in the brief |
  | Border clinics | Clinic names and addresses from public pages | Cite each source URL |

- **Rationale**: Principle II and FR-012. OSM attribution is required because routing results derive from OSM data.

## R11. Accessibility checks

- **Decision**: Automated checks with axe-core in a headless browser, a palette check for contrast and color-vision deficiency, and manual passes with keyboard only, VoiceOver, and reduced motion. The four bands use a sequential palette plus direct labels, so color is not the only channel.
- **Rationale**: Principle IV and FR-015 to FR-019. Automated tools catch contrast and labeling problems, while the manual passes cover the story flow.

## R12. Thumbnail and the 10-second test

- **Decision**: Render the first screen to a PNG with the same headless browser used for checks, then verify the headline is legible at gallery thumbnail size. Run the 10-second test (SC-001) with 5 people who have not seen the piece, and record their answers in the feature folder.
- **Rationale**: FR-021 and SC-001. The thumbnail then always matches the live first screen.

## R13. Find your town (spec amendment, 2026-12-14)

- **Decision**: Places are Wisconsin's 2020 Census county subdivisions with land area (cities, villages, and towns), read from the Census 2020 county subdivision gazetteer. Each place's trip starts at the gazetteer's internal point and is routed and calibrated exactly like a tract trip, to the same included clinics. The page gets one small `places.json` with the place name, kind, county, rounded minutes, band, and clinic. It loads after the map files, so the first screen does not wait for it. The finder is a fourth story step after the statewide map: a search box whose result marks the place and its clinic on the statewide map, sets the map clock to the place's drive time, and states the result in a sentence. Five places are checked by hand in Google Maps (SC-008).
- **Rationale**: County subdivisions cover every part of Wisconsin and use the names people give for where they live, including the civil towns that hold most rural residents. Routing from the place itself, rather than reusing the drive time of the tract that contains it, avoids a misleading answer where a large rural tract's population center is far from the place. Reusing the statewide map and clock keeps the finder inside the story instead of adding a second map.
- **Alternatives considered**: Census places (incorporated places and CDPs) miss civil towns, where many rural residents live. Clicking the map instead of typing a name is hard on a phone and poor for screen reader users. Showing the containing tract's drive time needs no new routing, but can be off by a band for large rural tracts. A population-weighted center for each place needs block-level shapes and is more work than the deadline allows.
