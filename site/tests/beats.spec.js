// T030: each beat reaches its end state, and scrolling back restores earlier beats.
import { expect, test } from "@playwright/test";
import { clockMinutes, shortPlace } from "../src/format.js";

// Scroll the way a reader does, in small increments so progress events fire along the way,
// until the trigger line (60% down the viewport) sits inside the step: near its end for the
// drive (step 1), so the drive completes, and at its middle for the others.
async function scrollToStep(page, n) {
  await page.locator(`.step[data-step="${n}"]`).evaluate(async (el, frac) => {
    const target = () => {
      const r = el.getBoundingClientRect();
      return r.top + r.height * frac - window.innerHeight * 0.6;
    };
    for (let i = 0; i < 200 && Math.abs(target()) > 40; i++) {
      window.scrollBy(0, Math.sign(target()) * Math.min(120, Math.abs(target())));
      await new Promise((r) => requestAnimationFrame(r));
    }
    window.scrollBy(0, target());
  }, n === 1 ? 0.95 : 0.5);
  await page.waitForTimeout(400);
}

test("beats render in order and re-render on the way back", async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector("html[data-ready=true]");
  const story = await (await page.request.get("/data/story.json")).json();
  const [b1, b2] = story.beats;

  await scrollToStep(page, 1);
  await expect(page.locator("#map .route")).toHaveCount(1);
  await expect(page.locator("#counter .counter__value")).toHaveText(clockMinutes(b1.minutes));

  await scrollToStep(page, 2);
  // The race draws over a faint copy of the Crandon route (T091); count the two trips only.
  await expect(page.locator("#map .route:not(.route--ghost)")).toHaveCount(2);
  await expect(page.locator("#map .chip").filter({ hasText: shortPlace(b2.origin_label) })).toHaveCount(1);
  await expect(page.locator("#sign-compare .sign__rows dd")).toHaveCount(2);

  await scrollToStep(page, 3);
  await expect(page.locator("#map .tract").first()).toBeVisible();
  await expect(page.locator("#legend")).toBeVisible();
  // The two drawn water tracts are too small to see at state scale, so the legend leaves the
  // hatch out (T087); the method note still explains them.
  await expect(page.locator("#legend .swatch--hatch")).toHaveCount(0);
  // T082: legend counts are story.json's people 65 and older per band, rounded to hundreds.
  const near = (n) => (Math.round(n / 100) * 100).toLocaleString("en-US");
  for (const [band, n] of Object.entries(story.beats[2].band_pop65)) {
    await expect(page.locator("#legend .legend__count").nth(story.beats[2].bands.indexOf(band))).toHaveText(near(n));
  }
  // T081: the band key inside the map; T086: the note that only network clinics count.
  await expect(page.locator("#map .map-key text")).toHaveCount(4);
  await expect(page.locator('[data-bind="network_note"]')).toContainText("Wisconsin Alzheimer's Institute network");
  await expect(page.locator("#counter")).toBeHidden();
  await expect(page.locator("#map-alt")).toHaveText(story.alt_text.beat3);

  await scrollToStep(page, 1);
  await expect(page.locator("#map .tract")).toHaveCount(0);
  await expect(page.locator("#map .route")).toHaveCount(1);
});
