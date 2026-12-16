# AI use log

BTAA asks entrants whether and how they used AI, and the constitution requires recording it as it happens. Each entry names the tool, what it did, and what a person checked or decided.

Tools so far: Claude Code (Anthropic), working in this repository, and the Claude (Anthropic) design canvas, which explored the visual directions in `design/`. Dave made every decision recorded in the brief, spec, and plan, and sent every email himself.

| Date | What AI did | What Dave did or checked |
|---|---|---|
| 2026-12-08 | Read the challenge and BTAA pages and the 2026 scoring rubric, and summarized the rules. | Chose to enter and chose the topic. |
| 2026-12-08 | Ran an idea-shaping interview and wrote the idea brief (`specs/ideas/rural-dementia-drive-time.md`). | Answered each question and set scope, non-goals, and the 10-second test. |
| 2026-12-08 | Searched for prior art at UW and elsewhere. | Reviewed findings. |
| 2026-12-08 | Wrote exploration scripts in `explore/`, parsed the WAI clinic list, geocoded clinics, and ran a rough drive-time check with OSRM. | Reviewed results. |
| 2026-12-08 | Looked up 8 trips in Google Maps through a browser extension and compared routing engines (`data/interim/validation_results.csv`). | Chose to reframe the headline around the Northwoods. |
| 2026-12-08 | Drafted two emails (DAPIR eligibility, a courtesy note to Amy Kind) with a separate fact-check pass. | Edited and sent the DAPIR email himself. Did not send the note to Amy Kind: it was about a map using the Area Deprivation Index, which the project dropped. |
| 2026-12-11 | Researched past contest winners and entries. | Chose an interactive screen piece over a physical object. |
| 2026-12-14 | Ran a second idea-shaping pass on the creativity treatment, then drafted the spec, plan, and tasks under `specs/001-northwoods-drive-time-story/`. | Chose the guided scroll story, the composite caregiver, the VA clinic rule, and the border clinic check. |
| 2026-12-14 | Wrote the pipeline, page, and tests; searched border clinics by hand; looked up 14 more trips in Google Maps through a browser extension; drafted the page copy. | Reviews each commit; approves the page copy (T025). |
| 2026-12-14 | Claude (Anthropic) design canvas explored three visual directions for every section of the page, using Dave's palette and maps drawn from the project's tract data, and wrote the design handoff (`design/design-handoff.md`). | Set the palette, chose direction C, and approves the spec amendment and new copy. |
| 2026-12-14 | Claude Code amended the spec and contracts for direction C, added tasks T061 to T075, and built the restyle on branch `001-road-sign-restyle`. | Approved the amendment; chose to keep the light band color, the hatch for tracts with no band, the section 7 copy, and the Overpass font. |
| 2026-12-14 | Claude Code agents scored the live page against the rubric (31 of 40) and brainstormed ways to raise it; another agent searched Michigan health system pages for border clinics. Claude Code amended the spec (FR-028 to FR-031) and built T078 to T083. | Chose tiers 1 to 3; decides on the two weaker Michigan candidates (T084) and reviews the changed copy (T085). |
| 2026-12-15 | Claude Code ran a scratch build with Aspirus Ironwood added, checked six drive times in Google Maps, read Aspirus, Bellin, and OSF pages in Chrome, and built the network-only clinic rule (T086). | Chose public data over a phone call, then chose the state-network headline and retiring the border check. |
| 2026-12-15 | Claude Code reviewed GSAP and similar libraries, proposed seven motion changes, amended the spec (FR-032 to FR-038), and built six of them (T088 to T096). | Chose six of the seven and declined the drive-time scrubber; reviews the motion before merge. |
| 2026-12-15 | Claude Code measured why moving between steps felt stuck or out of step, amended the spec (FR-039 to FR-042), and built T098 to T102. | Stated the problem, chose all four fixes, and reviews them in the preview. |
| 2026-12-15 | A separate Claude Code agent scored the deployed page against the BTAA guide (31 of 40, T050); Claude Code checked its claims, then rebuilt the phone layout as a map panel with cards below and fixed the sign, chip, and band labels (FR-047, T112). | Asked for the re-score; chose the phone and label fixes; reviews before deploy. |
| 2026-12-15 | A separate Claude Code agent fact-checked the live page (52 claims, T049); Claude Code then rewrote five unsupported or contradicted sentences and ran a plain-language pass on the page copy (T111). | Approved each fix and asked for the plain-language pass; reviews the copy before deploy. |
| 2026-12-15 | Claude Code checked Ackley to Marshfield in Google Maps, traced the gap to trip starts snapping to the lowest road class, measured how widespread it was, rebuilt every drive time with a road-class filter, and drew each finder place's road route (FR-045, FR-046, T107, T108). | Asked for road routes and the Google Maps check; chose each fix; reviews the changed numbers before deploy. |
| 2026-12-15 | Claude Code swept 17 window sizes, amended the spec (FR-043), and built an adaptive layout that measures the first screen and the map's overlays (T103, T104). | Asked for the layout to adapt to any window; reviews before merge. |
