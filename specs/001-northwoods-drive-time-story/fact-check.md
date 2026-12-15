# Fact check of the live page (T049)

- **Date:** 2026-12-15.
- **Page checked:** https://dmlyons2.github.io/northwoods-drive-time/ at commit cb65a69, after the
  road-class fix (T108). The visible text, the screen-reader-only text, and the first screen were
  captured from the live page.
- **Method:** a separate verifier, which had not seen how the numbers were built, recomputed each
  number from `data/interim/*.csv`. It used `site/public/data/story.json` only to find where a
  value came from, not as proof. It fetched each cited web page read-only. Both contradictions
  below were then re-checked by hand against `data/interim/trips.csv` and `origins.csv`.
- **Result:** 52 claims checked: 44 verified, 2 contradicted, 3 unsupported, 3 not checkable
  (statements about the author's own process).

## Not verified

| # | Claim on the page | Verdict | Evidence | What would settle it |
| --- | --- | --- | --- | --- |
| 1 | Method note: the Northwoods are the counties "where the drive from the county's most populous census tract to the nearest clinic is 90 minutes or more" | Contradicted | Langlade also meets that rule: its most populous tract, 55067960600 (4,450 people), is 91.1 minutes away. It was 89.9 before T108 raised the calibration factor. The pipeline tests only 4 counties named in advance (`config.NORTHWOODS_CANDIDATES`). | Dave decides: add Langlade to the Northwoods, or reword the rule to say the 4 counties were chosen in advance and each meets the 90-minute test |
| 2 | Beat three: "Those places are also older: 29% of their residents are 65 or older" | Contradicted under the natural reading | "Those places" follows "Oneida and Vilas counties", whose share is 30.2%. The 29% is the share across the 47 tracts in the 90-minute band (28.6%, `older_share_ge90` in `pipeline/pipeline/story.py`). | Reword the subject to the band's tracts, or change the number to 30% for Oneida and Vilas |
| 3 | Method note: the 4 VA clinics "serve veterans only" | Unsupported as worded | The WAI pages for the 2 Milwaukee VA clinics say they serve veterans and some dependents or family members who qualify for VA care; the Green Bay and Madison VA pages say nothing on eligibility. | Reword to "veterans and some family members who qualify for VA care", with a VA eligibility source |
| 4 | Method note: the network is "the one statewide list of memory clinics" | Unsupported | Rests only on `research.md`; no cited source. | Cite a source, or soften to "the only statewide list we found" |
| 5 | First screen: "Finding out whether memory loss is dementia usually starts at a memory clinic" | Unsupported | No source cited. The page's own Essentia source suggests talking to a primary care doctor first, who may refer on. | Cite a source, or soften, for example "often involves a memory clinic" |

## Fixes (T111, 2026-12-15, deployed at 1ba0edb, Pages run 49635294331)

Dave approved the five wording fixes. Each new claim was checked again before commit.

| # | New wording | Check |
| --- | --- | --- |
| 1 | "Florence, Forest, Vilas, and Oneida counties, which we chose at the start of the project. From each one's most populous census tract, the drive to the nearest clinic is 90 minutes or more." | The idea brief `specs/ideas/rural-dementia-drive-time.md` and the first `spec.md` (88d582e) name the four counties; the four times are 109.7, 123.7, 104.7, 108.0 |
| 2 | "The census tracts in that band are also older: 29%" | 28.6% across the 47 tracts in the 90-minute band |
| 3 | VA clinics "serve veterans and some family members who qualify for VA care" | WAI pages for the Milwaukee VA clinics |
| 4 | "the only statewide list of memory clinics we found" | States the project's own search, no outside claim |
| 5 | Dek: "Clinics in the Wisconsin Alzheimer's Institute network diagnose and treat Alzheimer's and related dementias. In Florence, Forest, Vilas, and Oneida counties, half of people 65 and older live 1 hour 48 minutes or more from the nearest one." | WAI network page: clinic teams train in "the diagnosis and treatment of Alzheimer's dementia and related disorders"; Northwoods 65+ median 108.0 min |

A plain-language pass (Dave asked for `stop-slop`) also changed wording without changing any number:
"Those are the two ends" was cut (no source shows the two trips are the extremes); the drive
paragraph, finder intro, AI-use line ("The project's public repository holds the full log",
checked: `ai-use.md` is on `origin/main`), and the method note's drive-time, finder, and limits
paragraphs moved to active voice; three sentences gained the comma after "Forest County".

After the deploy, the live page at 1366 by 768 showed all eight new phrases and checked numbers
(including 2 hr 04 min and 34,400) and none of the five old ones. At 390 by 844 the same held,
except the dek, which the phone layout hides by design (since f76ac85) in favor of the locator
caption.

## Verified

| Claim | Evidence |
| --- | --- |
| Crandon to Green Bay, 2 hr 04 min; nearest network clinic Prevea | `trips.csv` 55041950300: 123.7 min to Prevea; runner-up Marshfield 134.0 |
| Start is "near Crandon" | Origin about 5 km from Crandon |
| 4 hr 08 min there and back | 2 × 124 = 248 |
| Downtown Madison, 3 min | Tract 55025001706: 3.4 min to UW Health, 20 S. Park |
| Half of people 65+ within about 23 min statewide | 65+-weighted median 23.4 |
| Northwoods half at about 1 hr 48 min or more | 65+-weighted median 108.0 |
| About 92% of people 65+ within an hour | 976,272 of 1,060,017 = 92.1%; under 60 by the band cut points |
| 51% of the 90-minute band's 65+ live in Oneida and Vilas | (10,646 + 6,888) / 34,414 = 51.0% |
| 18% of residents statewide are 65+ | 1,060,017 / 5,893,718 = 18.0% |
| Longest drives cluster in the Northwoods | 30 of 47 tracts and 61.7% of the band's 65+ are in the 4 counties |
| Legend 637,200 / 339,100 / 49,300 / 34,400 | 637,152 / 339,120 / 49,331 / 34,414; they sum to all people 65+ |
| Stat sign 34,400 | 34,414 |
| Band labels | `config.BANDS`; no band mismatches in `trips.csv` |
| "Close to two hours" | Most-populous-tract times 104.7 to 123.7 min in the 4 counties; their median 108 |
| Florence, Forest, Vilas, and Oneida each meet the 90-minute test | 109.7, 123.7, 104.7, 108.0 min |
| Scaling factor 0.9465 from 22 trips, rural, small-city, and urban, against Google Maps | Median ratio over `check_trips.csv` = 0.94651; 22 rows, 3 settings |
| Largest calibration-trip error 9.8 min | Vernon County to La Crosse, 34.2 against 44 |
| Valhalla on OpenStreetMap, FOSSGIS server, no traffic | `config.VALHALLA_URL`; `auto` costing with no departure time |
| Finder: 1,909 places, county parts listed apart, start at the center of area, 1 without a road link | `places.csv` 1,910 rows with 1 unroutable (Gibraltar, Door County); county subdivision GEOIDs; gazetteer internal points |
| 6 places checked apart from calibration; largest difference 10.1 min; Ackley 88 against 78, outside a 10-minute tolerance | `place_checks.csv`; Ackley 88.12 against 78; tolerance is the larger of 10 min or 10% |
| 16 water tracts with no residents, 2 drawn with a hatch, 14 past the shoreline | 16 zero-population origins; 2 in `drawn_tracts.csv` with no land area |
| Trips start at tract population centers; 65+ from DHC table P12 | `origins.py` |
| WAI suggests bringing someone who knows the patient; results may come at a follow-up visit | WAI "When to seek help" page, fetched 2026-12-15 |
| 4 VA clinics are on the WAI list | Green Bay, Madison, and 2 Milwaukee VA clinics listed |
| Aspirus neurology covers memory disorders, in Rhinelander and Ironwood, Michigan; it can be closer | Aspirus pages, fetched 2026-12-15; Rhinelander to its nearest network clinic is 104.8 min |
| Essentia neurology and neuropsychology in Duluth | Essentia pages, fetched 2026-12-15 |
| Source retrieval dates (13 entries) | Match `data/interim/sources.csv` and `clinics.csv` |
| Credits name D3, TopoJSON, Scrollama, GSAP, Overpass | `site/package.json` |

Not checkable: the AI-use statement, "Dave Lyons made every design and data decision", and "a full log is kept with the project". These describe the author's own process.

## Cautions (within tolerance, but visible to a reader who checks)

- The headline trip reads 2 hr 04 min; Google Maps gave 1 hr 55 min for the same origin and clinic (`check_trips.csv`).
- The Madison trip reads 3 min; Google Maps gave 6 min.
