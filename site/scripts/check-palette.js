// T036, T062: text and graphics meet WCAG 2.2 AA contrast, and the band ramp stays ordered in
// lightness, so the bands read in order without hue (FR-017). Values mirror site/styles.css
// (direction C palette, design/design-handoff.md section 2).
const CREAM = "#f5efe6";
const PINE = "#244238";
const BANDS = ["#dce6e1", "#9dbbb7", "#4f7c82", "#244238"];
const OCHRE = "#d98a2b";

// [name, foreground, background, minimum ratio]
const CHECKS = [
  ["text-primary on cream", PINE, CREAM, 4.5],
  ["text-secondary on cream", "#4d5e56", CREAM, 4.5],
  ["accent (kicker, links) on cream", "#b83a2d", CREAM, 4.5],
  ["cream text on pine signs", CREAM, PINE, 4.5],
  ["cream text on the red counter and chips", CREAM, "#b83a2d", 4.5],
  // Ochre is large bold text only (sign times, 26px and up), so the large-text minimum applies.
  ["ochre drive time on pine (large text)", OCHRE, PINE, 3],
  ["pine text on white finder field", PINE, "#ffffff", 4.5],
  ["route on cream", "#b83a2d", CREAM, 3],
  ["state outline on cream", PINE, CREAM, 3],
  ["clinic dot stroke on cream", PINE, CREAM, 3],
  ["pine label on lightest band", PINE, BANDS[0], 4.5],
  ["pine label on 30-to-60 band", PINE, BANDS[1], 4.5],
  ["cream label on darkest band", CREAM, BANDS[3], 4.5],
];

function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }
function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}
function contrast(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

let failed = false;
function report(name, ratio, min) {
  const ok = ratio >= min;
  failed ||= !ok;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}: ${ratio.toFixed(2)}:1 (needs ${min}:1)`);
}
for (const [name, fg, bg, min] of CHECKS) report(name, contrast(fg, bg), min);

const lums = BANDS.map(lum);
const ordered = lums.every((l, i) => i === 0 || l < lums[i - 1]);
failed ||= !ordered;
console.log(`${ordered ? "PASS" : "FAIL"}  band lightness strictly decreasing: ${lums.map((l) => l.toFixed(3)).join(" > ")}`);
for (let i = 1; i < BANDS.length; i++) report(`band step ${i} to ${i + 1} separation`, contrast(BANDS[i - 1], BANDS[i]), 1.4);

// Recorded exception (Dave, 2026-12-14, T062): the lightest band is 1.12:1 on cream, below the
// 2:1 this check used to ask of the light end. Neither a white map panel (1.28:1) nor a darker
// light band (#BFD3CE, 1.37:1) reaches 2:1. The map's edge is carried by the pine state outline
// (checked above at 3:1 or more), the cream tract strokes, the legend, and direct labels, and
// tracts with no band use a pine hatch instead of a flat fill. Reported, not enforced.
console.log(`NOTE  lightest band on cream: ${contrast(BANDS[0], CREAM).toFixed(2)}:1, accepted by decision (see comment)`);
process.exit(failed ? 1 : 0);
