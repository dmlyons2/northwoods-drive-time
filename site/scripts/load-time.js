// T044 (SC-004): time until the first screen is readable on a throttled connection.
// Run after `npm run build`: node scripts/load-time.js [--identity] [--url <address>]
// With --url it measures that page (for example the deployed site, T048) and starts no server.
// "Readable" means the headline is bound from story.json, the hero sign shows its drive time,
// and the locator map has drawn: the page sets html[data-first-screen=true] at that point.
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";

const PORT = 4175;
const BUDGET_MS = 3000;
// --identity asks the server not to compress, the worst case if a host does not gzip .topojson.
const IDENTITY = process.argv.includes("--identity");
const urlAt = process.argv.indexOf("--url");
const TARGET = urlAt > 0 ? process.argv[urlAt + 1] : `http://localhost:${PORT}/`;

// Throughput in bytes per second. "Home" is a modest home broadband line; "Slow 4G" is the
// Lighthouse mobile throttling profile, a deliberately harsh case for the phone.
const PROFILES = [
  { name: "Home broadband (10 Mbps, 40 ms)", latency: 40, down: (10e6 / 8), up: (2e6 / 8) },
  { name: "Slow 4G (1.6 Mbps, 150 ms)", latency: 150, down: (1.6e6 / 8), up: (750e3 / 8) },
];
const VIEWPORTS = [
  { name: "laptop 1366x768", width: 1366, height: 768 },
  { name: "phone 390x844", width: 390, height: 844 },
];

const server = urlAt > 0
  ? null
  : spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { stdio: ["ignore", "ignore", "inherit"] });
// Wait until the page answers, up to 20 seconds.
for (let i = 0; i < 80; i++) {
  try { if ((await fetch(TARGET)).ok) break; } catch { /* not up yet */ }
  await new Promise((r) => setTimeout(r, 250));
}

let failed = false;
try {
  const browser = await chromium.launch({ channel: "chrome" });
  for (const profile of PROFILES) {
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
      if (IDENTITY) await cdp.send("Network.setExtraHTTPHeaders", { headers: { "Accept-Encoding": "identity" } });
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false,
        latency: profile.latency,
        downloadThroughput: profile.down,
        uploadThroughput: profile.up,
      });
      let bytes = 0;
      cdp.on("Network.loadingFinished", (e) => { bytes += e.encodedDataLength; });

      const start = Date.now();
      await page.goto(TARGET);
      await page.waitForSelector("html[data-first-screen=true]", { timeout: 30000 });
      const ms = Date.now() - start;
      const headline = await page.locator("#headline").innerText();
      const sign = await page.locator("#sign-hero .sign__time").innerText();
      const ok = ms <= BUDGET_MS && headline.length > 20 && /\d/.test(sign);
      if (!ok) failed = true;
      console.log(
        `${ok ? "PASS" : "FAIL"}  ${profile.name}, ${vp.name}: ${(ms / 1000).toFixed(2)} s, ` +
          `${Math.round(bytes / 1024)} KB transferred`,
      );
      await context.close();
    }
  }
  await browser.close();
} finally {
  server?.kill();
}
process.exit(failed ? 1 : 0);
