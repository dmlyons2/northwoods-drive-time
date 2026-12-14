# Accessibility and first-screen checks: 001 Northwoods drive-time story

Results of the manual and scripted checks in `quickstart.md`, steps 3 and 5.

## Thumbnail legibility (T043, FR-021)

- **Date:** 2026-12-14
- **How:** `site/scripts/render-static.js` renders the first screen at 1366 by 768 to
  `site/public/thumbnail.png`. The build copies it to `dist/thumbnail.png`. The PNG was scaled
  down to 400 and 300 pixels wide with `sips -Z` and checked by eye.
- **Result:** Pass. At both widths the headline ("In Wisconsin's Northwoods, the nearest memory
  clinic is close to two hours away.") and the clock reading "2 hr 02 min" are readable. The dek,
  the locator caption, and the clock's origin label are too small to read at 300 pixels. They
  support the headline but are not needed to understand it.

## First screen load time (T044, SC-004)

- **Date:** 2026-12-14
- **How:** `node site/scripts/load-time.js` after `npm run build`. The script serves `dist/` with
  `vite preview`, turns off the browser cache, throttles the network through the Chrome DevTools
  Protocol, and times from navigation until the page marks the first screen drawn (headline,
  hero clock, and locator map). Budget: 3 seconds. `--identity` asks the server not to compress,
  which is the worst case if the host does not gzip `.topojson` files.
- **Change made:** the first run failed the uncompressed slow 4G case (3.46 s), because the
  first screen waited for the 287 KB tract map that only beat 3 uses. `site/src/main.js` now
  draws the first screen from `story.json`, `sources.json`, and `context.topojson`, then fetches
  the tract map and routes.

| Connection | Compression | Laptop 1366 by 768 | Phone 390 by 844 | Result |
| --- | --- | --- | --- | --- |
| Home broadband (10 Mbps, 40 ms) | gzip | 0.30 s | 0.30 s | Pass |
| Home broadband (10 Mbps, 40 ms) | none | 0.44 s | 0.43 s | Pass |
| Slow 4G (1.6 Mbps, 150 ms) | gzip | 1.25 s | 1.25 s | Pass |
| Slow 4G (1.6 Mbps, 150 ms) | none | 1.94 s | 1.96 s | Pass |

Slow 4G is the Lighthouse mobile throttling profile, harsher than the "typical home connection"
in SC-004. These times are from a local server. Recheck on the deployed GitHub Pages URL in
T048.

## Keyboard, VoiceOver, and reduced motion (T037)

Not yet run.
