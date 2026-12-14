// T032 and T043: capture each beat's end state, and the first screen as the gallery thumbnail.
// Run after `npm run build`: node scripts/render-static.js
// Writes site/public/img/beat-1.png to beat-3.png (no-script fallback) and site/public/thumbnail.png.
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";

const PORT = 4174;
const server = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], { stdio: ["ignore", "ignore", "inherit"] });
// Wait until the preview server answers, up to 20 seconds.
for (let i = 0; i < 80; i++) {
  try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ }
  await new Promise((r) => setTimeout(r, 250));
}

try {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: "reduce" });
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForSelector("html[data-ready=true]");
  await page.evaluate(() => document.fonts.ready); // the signs are set in Overpass
  await page.screenshot({ path: "public/thumbnail.png" });

  await mkdir("public/img", { recursive: true });
  for (const [step, name] of [[1, "beat-1"], [2, "beat-2"], [3, "beat-3"]]) {
    await page.locator(`.step[data-step="${step}"]`).evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(600);
    // Beat 3's legend and stat sign sit in the step text (T068), so its picture is the viewport.
    const target = step === 3 ? page : page.locator(".scrolly__graphic");
    await target.screenshot({ path: `public/img/${name}.png` });
  }
  await browser.close();
  console.log("Wrote public/thumbnail.png and public/img/beat-1.png to beat-3.png");
} finally {
  server.kill();
}
