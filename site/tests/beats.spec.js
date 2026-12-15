// T030: each beat reaches its end state, and scrolling back restores earlier beats.
import { expect, test } from "@playwright/test";
import { clockMinutes, shortPlace } from "../src/format.js";

// Scroll the way a reader does, in small increments so progress events fire along the way,
// until the trigger line (the middle of the viewport, T099; 80% down on phones, T112) sits inside the step: near its end for the
// drive (step 1), so the drive completes, and at its middle for the others.
async function scrollToStep(page, n, frac = null) {
  await page.locator(`.step[data-step="${n}"]`).evaluate(async (el, frac) => {
    const target = () => {
      const r = el.getBoundingClientRect();
      const line = window.matchMedia("(max-width: 760px)").matches ? 0.8 : 0.5;
      return r.top + r.height * frac - window.innerHeight * line;
    };
    for (let i = 0; i < 200 && Math.abs(target()) > 40; i++) {
      window.scrollBy(0, Math.sign(target()) * Math.min(120, Math.abs(target())));
      await new Promise((r) => requestAnimationFrame(r));
    }
    window.scrollBy(0, target());
  }, frac ?? (n === 1 || n === 2 ? 0.95 : 0.5));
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

// T098 to T101: the race follows the scroll, the drive says when it has arrived, the step that
// matches the map is marked, and the progress marker shows where the reader is.
test("wayfinding: scroll-played race, drive cue, active step, and progress marker", async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector("html[data-ready=true]");
  const story = await (await page.request.get("/data/story.json")).json();
  const [b1, b2] = story.beats;
  const counter = page.locator("#counter .counter__value");
  const cue = page.locator("#drive-cue");

  await scrollToStep(page, 1, 0.3);
  await expect(cue).toHaveText(`On the way to ${b1.clinic_city}`);
  await expect(page.locator(".progress__stop.is-current")).toHaveText("The trip");
  await scrollToStep(page, 1);
  await expect(cue).toHaveText(`Arrived in ${b1.clinic_city}. Keep scrolling.`);
  await expect(page.locator('.step[data-step="1"]')).toHaveClass(/is-active/);

  // Partway into Madison's step the race is partway, and it waits there while the reader does.
  await scrollToStep(page, 2, 0.25);
  await page.waitForTimeout(800);
  const mid = await counter.textContent();
  expect(mid).not.toBe(clockMinutes(b1.minutes));
  await page.waitForTimeout(800);
  await expect(counter).toHaveText(mid);
  await expect(page.locator("#map .chip").filter({ hasText: "arrived" })).toHaveCount(1);
  await expect(page.locator(".progress__stop.is-current")).toHaveText(shortPlace(b2.origin_label).replace(/^downtown /i, ""));
  await expect(page.locator('.step[data-step="2"]')).toHaveClass(/is-active/);
  await expect(page.locator('.step[data-step="1"]')).not.toHaveClass(/is-active/);
  await scrollToStep(page, 2);
  await expect(counter).toHaveText(clockMinutes(b1.minutes));

  await scrollToStep(page, 3);
  await expect(page.locator(".progress__stop.is-current")).toHaveText("The state");
  await expect(page.locator(".progress__stop.is-done")).toHaveCount(2);
});
