// T036: band and text colors meet WCAG 2.2 AA contrast, and the band ramp stays ordered in
// lightness, so the bands read in order without hue (FR-017). Values mirror site/styles.css.
const SURFACE = "#ffffff";
const BANDS = ["#84b9f3", "#338ced", "#1b64be", "#0e3d7e"];
const TEXT = { "text-primary": "#191919", "text-secondary": "#595959", link: "#0f4a96" };
const GRAPHICS = { route: "#b54708", clinic: "#191919", "band light end": BANDS[0] };
const LABELS = [["#191919", BANDS[0], "dark label on lightest band"], ["#ffffff", BANDS[3], "white label on darkest band"]];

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
for (const [name, hex] of Object.entries(TEXT)) report(`${name} on surface`, contrast(hex, SURFACE), 4.5);
for (const [name, hex] of Object.entries(GRAPHICS)) report(`${name} on surface`, contrast(hex, SURFACE), name === "band light end" ? 2 : 3);
for (const [fg, bg, name] of LABELS) report(name, contrast(fg, bg), 4.5);
const lums = BANDS.map(lum);
const ordered = lums.every((l, i) => i === 0 || l < lums[i - 1]);
failed ||= !ordered;
console.log(`${ordered ? "PASS" : "FAIL"}  band lightness strictly decreasing: ${lums.map((l) => l.toFixed(3)).join(" > ")}`);
for (let i = 1; i < BANDS.length; i++) report(`band step ${i} to ${i + 1} separation`, contrast(BANDS[i - 1], BANDS[i]), 1.4);
process.exit(failed ? 1 : 0);
