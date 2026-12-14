# Design handoff: direction C, "Road sign"

Dave chose this direction on 2026-12-14, from three explored on a Claude design canvas:
https://claude.ai/code/artifact/db011acb-2515-415f-afae-7519fe79baf1

This folder holds:

- `design-handoff.md`: this file. The spec for the restyle.
- `renders/`: a picture of each section in direction C, plus `directions-side-by-side.png`
  showing all three directions. These are rendered from the canvas files outside the canvas
  viewer, with real fonts and the real map data.
- `reference/*.dc.html`: the canvas artboards for direction C. They are design mockups, not
  site code. Read them for layout, sizes, and colors. Their `/_blob/...` image links point to
  map pictures on the canvas and do not resolve here. The site keeps drawing its maps with d3.
- `reference/render_map_svgs.py`: the script that drew the canvas map pictures from
  `site/public/data/*.topojson`. Useful only as a reference for the new map colors.

The restyle changes how the page looks. It does not change the data, the pipeline, the story
order, or the approved copy, except for the few new strings listed in section 7.

## 1. Spec change needed first

Principle III says a change like this needs a spec amendment before it is built. Dave approves
the amendment.

| Item | Now | Change to |
|---|---|---|
| FR-001 | First screen shows "a drive-time clock for the Crandon-area trip" | "a drive-time sign for the Crandon-area trip": a highway-style guide sign naming the nearest clinic's city and the drive time |
| FR-003 | "a clock advancing in step" | "a drive-time counter advancing in step" (the red "On the road" sign, section 5.2) |
| `contracts/page.md`, first screen item 2 | "The beat-one clock" | "The beat-one sign" |
| `contracts/page.md`, beat 1 row | "the clock advances" | "the counter advances" |
| Spec header | | Add an **Amended** line dated the day of the change, naming direction C |

Also update any task or test that names the clock (for example `site/tests/first-screen.spec.js`
and `site/src/clock.js` callers).

## 2. Colors

Dave picked this palette. Use roles in `site/styles.css`, not raw hex, as the file does now.

| Role | Hex | Use |
|---|---|---|
| `--surface-1` | `#F5EFE6` cream | Page ground |
| `--surface-2` | `#EAE1D3` | Raised panels, selected list rows, land outside Wisconsin on the route map (`#E9E2D6` on the canvas) |
| `--text-primary` | `#244238` pine | Text, outlines, the sign panel |
| `--text-secondary` | `#4D5E56` | Secondary text (6.02:1 on cream) |
| `--accent` | `#B83A2D` barn red | Route, trip origin dot, kicker, focus ring, "On the road" sign, links (4.99:1 on cream) |
| `--sign-number` | `#D98A2B` ochre | Drive time on the pine sign only (3.99:1 on pine; large bold text only) |
| `--placeholder-text` / `--placeholder-fill` | `#8A5410` / `#F4E3C8` | Bracketed placeholders while place trips are missing (5.1:1) |
| `--rule` | `#DCD0BC` | Dividers |
| `--band-lt30` | `#DCE6E1` | Under 30 min |
| `--band-30to60` | `#9DBBB7` | 30 to 60 min |
| `--band-60to90` | `#4F7C82` teal | 60 to 90 min |
| `--band-ge90` | `#244238` pine | 90 min or more |
| `--clinic` | `#D98A2B` fill, `#244238` stroke | Clinic dots |

Contrast rules that come with it:

- Teal (`#4F7C82`) is 4.05:1 on cream. Use it for fills and large type only, never small text.
- Ochre fails as text on cream (2.41:1). Use it only on pine.
- Band labels: pine text on the two light bands, cream text on pine. Do not put any text on the
  teal band (cream on teal is 4.05:1). The site already labels only the two ends of the scale,
  which fits.
- The band ramp gets darker at every step (luminance 0.772, 0.461, 0.177, 0.046). Each step is at
  least 1.61:1 from the next.

**Open decision for Dave.** `site/scripts/check-palette.js` wants the lightest band at 2:1 or
more against the surface. Against cream it is 1.12:1. A darker light band (`#BFD3CE`) only
reaches 1.37:1 and narrows the first step. Options:

1. Keep `#DCE6E1`. Rely on the pine state outline and the cream tract strokes to show the edge,
   and change that one check to document the reason.
2. Draw the map panel on white (`#FFFFFF`) inside the cream page.

Update `check-palette.js` to the new values either way, so `npm run check` tests this palette.

## 3. Type

- One family: **Overpass**, weights 400, 600, 700, 800. Overpass is open source (SIL OFL) and
  modeled on highway sign lettering.
- Self-host it (for example the `@fontsource/overpass` package, bundled by Vite). The canvas
  loaded it from Google Fonts, but the page contract allows no third-party requests.
- Sizes on the 1366 by 768 desktop frame: kicker 15px/800, uppercase, 0.14em tracking, barn red;
  headline 54px/800, line height 1.06; section heads 34px/800; body 19px/400, line height 1.55;
  small notes 15px; sign city 76px/800; sign drive time 80px/800.
- Phone (390 wide): headline 32px; sign city and drive time 42px; body 15px to 17px.
- Use `font-variant-numeric: tabular-nums` on every drive time.

## 4. The guide sign

This is the direction's core element. It is used on the first screen, in beat two, beat three,
and in the finder result.

Structure: an outer pine panel with rounded corners, a cream border inset inside it, and cream
text.

```css
.sign { background: var(--text-primary); border-radius: 22px; padding: 12px; }
.sign__inner { border: 5px solid var(--surface-1); border-radius: 14px;
  padding: 30px 40px 34px; color: var(--surface-1); display: flex; flex-direction: column; gap: 6px; }
.sign__eyebrow { font-size: 24px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
.sign__place { font-size: 76px; font-weight: 800; line-height: 1.05; }
.sign__rule { height: 3px; background: var(--surface-1); opacity: 0.6; margin: 18px 0 14px; }
.sign__time { font-size: 80px; font-weight: 800; line-height: 1; color: var(--sign-number); }
.sign__from { font-size: 20px; line-height: 1.4; }
```

Smaller versions scale these down: 16px radius, 8px padding, and a 4px border for the beat-two
and beat-three signs.

The up-and-right arrow is an inline stroke SVG (cream, stroke width 8, round caps) and is
`aria-hidden`.

**Accessibility.** The canvas mockups mark the sign `role="img"` with an `aria-label`. On the
site, keep the sign as real text that a screen reader reads in order ("Nearest memory clinic.
Green Bay. 2 hr 02 min, by car from near Crandon, Forest County, to Prevea Health Clinic"). Mark
only the arrow and the divider `aria-hidden`. Keep the headline as the page's only `h1`.

Map label chips use the same look at small size: pine fill, a 2px cream border, a 3px pine
outline, 6px radius, 16px/800 text.

## 5. Section by section

See `renders/` for each one.

### 5.1 First screen (`renders/C-hero.png`, `renders/C-phone.png`)

- Desktop: a two-column grid. Text on the left (kicker, `h1`, then a row with the locator at
  about 120px wide and the dek). The sign is 640px wide on the right. "Scroll to take the drive"
  with a red down arrow is centered at the bottom.
- The dek on the canvas is a shortened version: "Finding out whether memory loss is dementia
  usually starts at a memory clinic. In Forest, Vilas, and Oneida counties, that means a long
  drive." Dave must approve it or keep the approved dek.
- Phone: stacked in this order: kicker, `h1`, sign, then locator with caption. All of it fits in
  390 by 844 with no scrolling. This meets FR-001 and FR-019 as amended.
- The locator now shades the three Northwoods counties in pine on `--surface-2` counties with
  `#C8BCA8` county lines and a pine state outline.
- This screen doubles as the contest thumbnail. Regenerate `site/public/thumbnail.png` and
  check that the sign reads at thumbnail size.

### 5.2 The drive, beats one and two (`renders/C-drive.png`)

- Route map: counties on `--surface-2`, the Northwoods counties in `--band-lt30`, US and
  interstate roads in `#C8BCA8`, and the route in barn red. Land outside Wisconsin is a flat
  neutral tone, not water.
- Endpoints: a red origin dot with a cream ring, and an ochre clinic dot with a pine ring. Their
  labels are sign chips ("Crandon"; "Green Bay · Prevea Health Clinic").
- The map clock is replaced by a small barn-red sign at the top right of the map. It has a cream
  inset border and reads "On the road", then the elapsed time (40px/800, h:mm), then "hr : min".
  It counts up in step with the route as the clock does now, and shows the final value with
  reduced motion.
- Beat two adds a compact comparison sign in the text column: "Nearest memory clinic", then two
  rows, "from near Crandon" 2 hr 02 min and "from downtown Madison" 3 min. The times are in
  ochre and right-aligned.
- The composite label stays with beat one: "A composite story." in bold, then the approved
  sentence, in 15px secondary text. No left-border bar.

### 5.3 The whole state (`renders/C-state.png`)

- Tract map with the new band ramp. Tracts get thin cream strokes, county lines are cream, and
  the state outline is pine. Clinic dots are ochre with a pine stroke.
- Direct labels as sign chips: "Northwoods · 90+ min" over the dark cluster, a red chip
  "Crandon 2:02" at the origin, and a cream chip with a pine border, "Madison 3 min", at the
  Madison origin.
- The text column gets a stat sign: "33,500" in ochre at 54px, then "people 65 and older live 90
  minutes or more from a memory clinic". Build the number from `story.json`'s `pop65_ge90`,
  rounded to the hundred as `copy.js` does now.
- Legend: an uppercase caption, "Drive to the nearest memory clinic", then one row per band (a
  56 by 18px swatch and its label) and a clinic dot row.

### 5.4 Find your town (`renders/C-town.png`)

- Heading: "Make your own sign" (new copy, see section 7).
- The combobox keeps its current behavior and markup. Restyle it to a white field with a 2px pine
  border, a 6px radius, and 19px text.
- The result is a sign: "Nearest memory clinic", then the clinic's city with an arrow, then the
  drive time in ochre, then "by car from {place}, {county} County". Keep the live-region
  sentence for screen readers.
- Below the sign: "For comparison: near Crandon, 2 hr 02 min. Downtown Madison, 3 min." Then
  the line "What you type stays in your browser."
- The map dims (tract layer at about 55% opacity) and marks the place with a red dot and a sign
  chip, and marks its clinic when place trips exist.
- The canvas shows `[CLINIC CITY]` and `[DRIVE TIME]` because `places.json` is not built yet.
  Use real values from the finder data.

### 5.5 Method and sources (`renders/C-method.png`)

- The section head is a small sign: "How this was made" at 30px/800, cream on pine.
- Two columns: the method notes, use of AI, and credits on the left, and sources on the right
  (about 440px). Each source shows its linked name in bold, then publisher, vintage, and
  retrieval date. A 2px pine rule goes above the first source, and 1px rules between the rest.
- The canvas groups the four border-check clinics into one source entry. The list is built from
  `sources.json`, so this is optional.

## 6. Scope guardrails

- No new views, layers, or interactions beyond the spec (Principle III). The sign is a restyle
  of the clock's job, not a new feature.
- FR-009 still holds: no ranking of counties or places. The stat sign states one total, not a
  ranked list.
- Reduced motion, keyboard use, and no-script fallbacks keep working. Regenerate
  `public/img/beat-*.png` with `scripts/render-static.js` after the restyle.
- Run `npm run check`, then the a11y tests, then update `a11y-check.md` and the rubric
  self-score.

## 7. New or changed copy that needs Dave's approval

| Where | Text |
|---|---|
| First-screen sign | "Nearest memory clinic" / "Green Bay" / "2 hr 02 min" / "by car from near Crandon, Forest County, to Prevea Health Clinic" |
| First-screen dek (shortened) | "Finding out whether memory loss is dementia usually starts at a memory clinic. In Forest, Vilas, and Oneida counties, that means a long drive." |
| Map counter | "On the road" / "hr : min" |
| Beat-two sign | "Nearest memory clinic" / "from near Crandon" / "from downtown Madison" |
| Beat-three stat sign | "people 65 and older live 90 minutes or more from a memory clinic" |
| Finder heading | "Make your own sign" |
| Finder result sign | "Nearest memory clinic" / "{city}" / "{drive time}" / "by car from {place}, {county} County" |
| Finder comparison line | "For comparison: near Crandon, 2 hr 02 min. Downtown Madison, 3 min." |
| Method head | "How this was made" (the existing heading) |

Build the city, drive time, and county strings from `story.json` and the finder data, never as
typed values (Principle V).

## 8. AI-use log row to add

Add to `specs/001-northwoods-drive-time-story/ai-use.md`:

| Date | What AI did | What Dave did or checked |
|---|---|---|
| 2026-12-14 | Claude (Anthropic) design canvas explored three visual directions for every section of the page, using Dave's palette and maps drawn from the project's tract data, and wrote this handoff. | Set the palette, chose direction C, and approves the spec amendment and new copy. |

The log header says "Tool for every entry so far: Claude Code". Change it to name both tools.
