# Data visualization practices review

- **Date:** 2026-12-15
- **Page reviewed:** https://dmlyons2.github.io/northwoods-drive-time/ (main at ecf670c)
- **Question:** what do university data visualization guides recommend, and where does the page
  fall short of them?

## Sources read

Searches found no single campus style guide at UW-Madison, and no public data visualization
guide from a Big Ten flagship other than a Minnesota marketing blog post. These pages were read in
full on 2026-12-15:

| Institution | Page | Focus |
| --- | --- | --- |
| UW-Madison | [Complex images](https://digitalaccessibility.wisc.edu/make-it-accessible/complex-images/) (the old it.wisc.edu data visualization page redirects here) | Alt text, long descriptions, tables, contrast; cites the [UW-Madison Digital Accessibility Policy](https://policy.wisc.edu/library/UW-519) |
| University of Washington | [Making data visualizations accessible](https://www.washington.edu/accesstech/dataviz/) | WCAG, hover content, tables, downloads |
| Duke | [Data visualization](https://web.accessibility.duke.edu/how/data-visualization/) | Contrast, captions, a data table |
| Northeastern | [Accessibility tutorial](https://subjectguides.lib.neu.edu/dataviz/accessibility/tutorial) | Color, text, interaction, animation |
| UC Berkeley Library | [Design considerations](https://guides.lib.berkeley.edu/data-visualization/design) | Color, type, labels, gridlines |
| Carnegie Mellon | [Data visualization design guidelines](https://www.cmu.edu/brand/brand-guidelines/data-viz.html) | Titles, labels, legends, maps, tooltips |
| University at Buffalo Libraries | [Best practices](https://research.lib.buffalo.edu/dataviz/best-practices) | Chart choice, color, labels |
| Penn State (GEOG 486) | [Making choropleth maps](https://courses.ems.psu.edu/geog486/node/881), [Making sense of maps](https://courses.ems.psu.edu/geog486/node/882) | Classification, class count, legend notes |

The University of Missouri guide returned HTTP 404. Axis Maps' cartography guide was also read as
a non-university check on the choropleth advice.

## What the page already does

Each of these matches advice in at least two of the guides above.

- **Map type:** shades a derived value (drive time), not a raw count; sequential, light to dark;
  4 classes at fixed thresholds (Axis Maps: 3 to 7; Penn State: fewer is better; manual breaks
  suit set thresholds).
- **Color:** one hue family, checked for color-vision deficiency; color is never the only cue,
  since every band also has a text label and a count.
- **Labels:** direct labels on the map (place chips), commas in numbers, rounded values, a
  zero-based bar for each legend count.
- **Text:** a sans-serif face, plain language, a headline that states the finding.
- **Sources:** every source cited with its retrieval date; the method and its limits on the page.
- **Access:** a text description of each map step in the page copy; keyboard access to every
  step; reduced motion honored; automatic motion under 5 seconds (the longest, the keyboard-played
  drive, is 4 seconds); no sideways scrolling from 320 px wide; underlined links.

## Recommendations

Ranked by how directly a guide calls for the change, then by effort. Effort assumes the January
6, 2027 deadline.

| # | Change | Why (guides) | Effort |
| --- | --- | --- | --- |
| 1 | **List the 31 clinics on the map in text**, for example an expandable "Memory clinics on the map" list under the legend. | Clinic names now appear only on mouse hover (`site/src/map.js`), and the map is hidden from screen readers. CMU: do not put key information only in tooltips. University of Washington: hover content must reach keyboard and screen reader users. | 1 to 2 hours |
| 2 | **Add a data table for the state map**: by county, people 65 and older, the 65+ median drive, and the share 90 minutes or more away. Put it in an expandable section, with a CSV of the finder's places beside it. | Duke calls a matching data table the most important step. UW-Madison: share the data in a table when a chart holds too much to describe. University of Washington and Duke: offer a download. The pipeline must write the table (constitution Principle V). | Half a day |
| 3 | **Run the VoiceOver pass (T037).** | University of Washington: dynamic changes need audible cues, and hover content must reach screen readers. The page's screen-reader text has been checked by tools, never heard by a person. | 1 hour, Dave |
| 4 | **Record the band-contrast decision against UW-Madison's 3:1 guidance.** Neighboring bands measure 1.61, 2.25, and 2.37 to 1; the lightest band against the page is 1.12 to 1. A 4-class sequential ramp cannot reach 3:1 between every pair. The page gives the same information in text (legend counts, step text, finder). Either record that reasoning in `a11y-check.md`, or add a pine outline around the state so the lightest band has an edge. | UW-Madison: 3:1 for important visuals such as bars and lines. | 30 minutes to record; 1 hour for the outline |
| 5 | **Test at 200% browser zoom and with increased text spacing.** | University of Washington: text must be resizable. These are WCAG 2.2 AA checks (1.4.4 and 1.4.12) not yet run. | 1 hour, automated |
| 6 | **Explain the band breaks in one sentence** in the method note: half-hour steps, with 60 minutes matching "within an hour" and 90 minutes defining the Northwoods. | Penn State: annotate why a break sits where it does. | 15 minutes, copy change |
| 7 | **Consider step headings that state the finding**, such as "2 hours 4 minutes each way" for "The trip". | CMU: titles should state the story the chart tells. The headline already does; the step headings ("The trip", "From Madison", "The whole state") only name the topic. | 30 minutes, copy change |

## Outcome (2026-12-15)

Dave approved items 1, 2, 4, and 5. Built as T113 to T115 (see `tasks.md` and `a11y-check.md`).

- **Item 2, changed:** the county table shipped; the CSV download did not. FR-020 and the
  constitution's BTAA rule forbid data downloads on the page, so this review should not have
  suggested one.
- **Item 4, corrected:** the state outline already exists in every map step, so no outline was
  added; the decision is recorded instead.
- **Items 3, 6, and 7:** not built. Item 3 is T037, Dave's VoiceOver pass.

## Considered and not recommended

- **All caps in sign eyebrows and the kicker.** Berkeley and Northeastern advise against all caps.
  The page sets the case with CSS, so screen readers read the source text in normal case, and the
  labels are a few words long and imitate road signs on purpose.
- **Dropping the legend for direct labels.** Berkeley, CMU, and Buffalo prefer direct labels, but
  a choropleth needs a key for its classes. The page labels places directly and keeps the key.
- **Large, sparsely populated tracts dominating the map.** None of the guides read covers this.
  The legend's population bars already show how few people live in the darkest band.
