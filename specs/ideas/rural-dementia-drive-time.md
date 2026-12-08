# Rural Wisconsin dementia: drive time to a memory clinic

- **Verdict:** Build
- **Date:** 2026-12-08

## Problem

Dave wants a faculty/staff entry for Bucky's Data Viz Challenge 2027, due 11:59 pm Wednesday, January 6, 2027. The story is access: older adults in rural Wisconsin face dementia but live far from memory diagnostic clinics. County Alzheimer's prevalence among people 65 and older is nearly flat across Wisconsin (about 9.3% to 11.0% in the excerpt reviewed), so the gap has to show up in distance to care, not in rates.

## Why this verdict

- The story can be measured with public Wisconsin data: county prevalence, Wisconsin Alzheimer's Institute (WAI) clinic locations, and the 65+ population.
- Dropping ADI removes the Neighborhood Atlas licensing blocker. Its terms exclude republishing or redistributing the data without written permission from UW-Madison.
- The scope is one static map and one number, which fits the time left before the deadline.
- Risk: a shaded drive-time map is a common form. The BTAA rubric scores "standard or overused visualization type" at 5 to 6 for creativity, so the design has to earn that score.

## Next actions

- Dave: email dapir@provost.wisc.edu to confirm that staff in the organizing unit can enter.
- Pull the full county table from the Alzheimer's Association prevalence spreadsheet. Only an excerpt has been reviewed.
- Get the current WAI memory clinic list and record its date.
- Run a rough drive-time check early. If most people 65 and older are within an hour of a clinic, rethink the headline.
- Dave: give Amy Kind's office (CHDR and the Orion Initiative) a heads-up before publishing.

## Smallest valuable slice

One static map of Wisconsin, shaded by drive time to the nearest WAI memory clinic, with the clinics marked, plus one headline number such as "X% of Wisconsinites 65+ live more than an hour from a memory clinic." It is published on a blog-style page that serves as the public URL.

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

## Parked for /speckit-plan

- How to calculate drive time (routing engine, origin units, population weighting).
- Where the 65+ population counts come from.
- Mapping tool and hosting for the public page (no login, data downloads disabled).

## Related

- Challenge: https://data.wisc.edu/love-data-week/buckys-data-viz-challenge/
- BTAA faculty championship: https://btaa.org/technology/love-data-week/data-viz-faculty-championship
- BTAA 2026 scoring rubric: `reference/btaa-ldw-2026-data-viz-scoring.pdf`
- Alzheimer's Association Wisconsin prevalence: https://www.alz.org/getmedia/0618d96c-e04d-4227-86e6-a0f157f4a997/wi_prevalence-map-and-spreadsheet.pdf
- DHS dementia projections (P-01049): https://www.dhs.wisconsin.gov/publications/p01049.pdf
- WAI memory clinic network list: https://wai.wisc.edu/memory-clinic-network-list/
- Neighborhood Atlas terms of use: https://www.neighborhoodatlas.medicine.wisc.edu/terms-of-use
- Orion Initiative: https://med.wisc.edu/orion
- WAI network paper (PMC12724795): https://pmc.ncbi.nlm.nih.gov/articles/PMC12724795/
- WMJ 2022, Hunt et al.: https://wmjonline.org/wp-content/uploads/2022/121/3/226.pdf
- AHW rural dementia project: https://ahwendowment.org/AHW/Public-and-Community-Health-Improvement/Improving-Access-to-Quality-Dementia-Care-Services-in-Underserved-Rural-Wisconsin.htm
- WSU neurologist-distance study (DOI 10.1002/alz.13756): https://research.wsu.edu/news/rural-and-minority-dementia-patients-face-disparities-in-access-to-neurologists-3
- Jira: no related DAPIR tickets found.
- 
