# Rural Wisconsin dementia: drive time to a memory clinic

- **Verdict:** Build
- **Date:** 2026-12-08
- **Updated:** 2026-12-08. Dave reframed the headline around the Northwoods after the drive-time check.

## Problem

Dave wants a faculty/staff entry for Bucky's Data Viz Challenge 2027, due 11:59 pm Wednesday, January 6, 2027. The story is access: older adults in rural Wisconsin face dementia but live far from memory diagnostic clinics. County Alzheimer's prevalence among people 65 and older is nearly flat across Wisconsin (9.2% to 12.5% across all 72 counties, highest in urban Milwaukee), so the gap has to show up in distance to care, not in rates.

A rough drive-time check, calibrated against Google Maps, puts about 94% of Wisconsinites 65 and older with Alzheimer's within an hour of a WAI network clinic. A statewide share is too small to carry the piece. The gap is concentrated in the Northwoods: from the most populous parts of Florence, Forest, Vilas, and Oneida counties, the nearest WAI clinic is 1 hour 44 minutes to 1 hour 56 minutes away by Google Maps. The headline is about that region.

## Why this verdict

- The story can be measured with public Wisconsin data: county prevalence, Wisconsin Alzheimer's Institute (WAI) clinic locations, and the 65+ population.
- Dropping ADI removes the Neighborhood Atlas licensing blocker. Its terms exclude republishing or redistributing the data without written permission from UW-Madison.
- The scope is one static map and one headline finding, which fits the time left before the deadline.
- Risk: a shaded drive-time map is a common form. The BTAA rubric scores "standard or overused visualization type" at 5 to 6 for creativity, so the design has to earn that score.

## Next actions

- Done 2026-12-08: Dave emailed dapir@provost.wisc.edu to ask whether DAPIR staff can enter. DAPIR confirmed by 2026-12-11 that he can go ahead.
- Done 2026-12-08: pulled the full county table and the WAI clinic list (35 clinic pages), and ran a rough drive-time check calibrated against Google Maps for 8 trips.
- Dave: send the heads-up to Amy Kind. A draft exists, and the DAPIR go-ahead unblocks it.
- Ask WAI whether the Rhinelander (Oneida County) clinic left the network. It is not on the current list.
- Check for memory clinics just across the state line, especially near Florence County (Iron Mountain, Michigan), before naming that county in the headline.
- Get a free Census API key for block-group 65+ counts.

## Smallest valuable slice

One static map of Wisconsin, shaded by drive time to the nearest WAI memory clinic, with the clinics marked, plus one headline about the Northwoods, such as "In Wisconsin's Northwoods, the nearest memory clinic is close to two hours away." It is published on a blog-style page that serves as the public URL.

## Not doing

- ADI in the first version.
- Interactivity.
- Proposing fixes. The piece shows the gap only. It does not recommend where new clinics go or score counties on need.

## How we'll know it worked

- Someone who has never seen it can repeat the headline finding in one sentence after about 10 seconds with the map.
- Being chosen to represent UW-Madison at BTAA would be a bonus, not the test.

## Revisit if

- ADI: the Neighborhood Atlas grants written permission for a public, no-login visualization. Even then, ADI is valid only at the census block-group level.

## Alternatives considered

- ADI map: the Neighborhood Atlas already publishes a public block-group map, and the license blocks republishing.
- Dashboard: most 2026 BTAA faculty entries were Tableau, Looker, or Splunk dashboards, and none of them won.
- Dementia care specialists as the measure of access: 2021 Wisconsin Act 58 extended the program to every county and Tribal Nation, so it shows no county-level gap.
- Prior art (checked 2026-12-08): no published drive-time analysis of Wisconsin memory clinics found.
  - CHDR lists no project on dementia care access or travel distance.
  - The Orion Initiative (UW SMPH, led by Amy Kind, launched June 2025) funds rural and academic specialty partnerships to improve rural access. It shares the goal but does not map distance.
  - WAI's network paper (LeCaire et al., 2025) compares patients at 17 primary-care and 11 specialty clinics, with no geography in the text.
  - WMJ 2022 (Hunt et al.) surveyed COVID-era service use and measured no distance.
  - The AHW rural dementia project (2006) built care networks, with no maps.
  - The closest method is out of state: a 2024 Washington State University study found about 9 miles to a neurologist in urban areas versus about 100 miles in rural areas.
  - Not checked: PMC11970222 (blocked by a CAPTCHA), the figures in the WAI paper, and any unpublished UW analysis.

## Open questions

- Should "memory clinic" mean only the WAI network clinics (about 40 to 44), or also memory clinics outside that network?
- Should prevalence be Alzheimer's only (Alzheimer's Association, 2020) or all dementia (DHS P-01049)? The two are not directly comparable.
- Should "rural" follow the DHS definition (fewer than 20 people aged 60 or older per square mile) or another standard?
- Do the Alzheimer's Association and WAI terms allow public reuse?
- What visual treatment lifts creativity above the "standard map" score?
- Which counties make up the "Northwoods" in the headline? The rough check's longest drives were Florence, Forest, Vilas, Oneida, and Langlade. Price was about an hour.
- Should the map show the whole state and highlight the Northwoods, or focus on the region?

## Parked for /speckit-plan

- How to calculate drive time (routing engine, origin units, population weighting). In the rough check, OSRM's public server ran 1.34 times Google Maps on rural trips, and Valhalla ran 1.10 times. Use Valhalla or a calibrated engine, and report the calibration.
- Where the 65+ population counts come from.
- Mapping tool and hosting for the public page (no login, data downloads disabled).

## Related

- Challenge: https://data.wisc.edu/love-data-week/buckys-data-viz-challenge/
- BTAA faculty championship: https://btaa.org/technology/love-data-week/data-viz-faculty-championship
- BTAA 2026 scoring rubric: https://btaa.org/docs/default-source/research-data/btaa-ldw-2026-data-viz-scoring.pdf
- Alzheimer's Association Wisconsin prevalence: https://www.alz.org/getmedia/0618d96c-e04d-4227-86e6-a0f157f4a997/wi_prevalence-map-and-spreadsheet.pdf
- DHS dementia projections (P-01049): https://www.dhs.wisconsin.gov/publications/p01049.pdf
- WAI memory clinic network list: https://wai.wisc.edu/memory-clinic-network-list/
- Neighborhood Atlas terms of use: https://www.neighborhoodatlas.medicine.wisc.edu/terms-of-use
- Orion Initiative: https://med.wisc.edu/orion
- WAI network paper (PMC12724795): https://pmc.ncbi.nlm.nih.gov/articles/PMC12724795/
- WMJ 2022, Hunt et al.: https://wmjonline.org/wp-content/uploads/2022/121/3/226.pdf
- AHW rural dementia project: https://ahwendowment.org/AHW/Public-and-Community-Health-Improvement/Improving-Access-to-Quality-Dementia-Care-Services-in-Underserved-Rural-Wisconsin.htm
- WSU neurologist-distance study (DOI 10.1002/alz.13756): https://research.wsu.edu/news/rural-and-minority-dementia-patients-face-disparities-in-access-to-neurologists-3
- Drive-time validation, 8 trips (Google Maps, OSRM, Valhalla): `data/interim/validation_results.csv` (untracked)
- Jira: no related DAPIR tickets found.
- 
