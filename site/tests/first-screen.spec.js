// T024, T072: the first screen carries the headline, the drive-time sign, and the locator with no
// scrolling (FR-001, FR-019).
import { expect, test } from "@playwright/test";
import { formatMinutes, spokenMinutes } from "../src/format.js";

async function inViewport(page, selector) {
  const box = await page.locator(selector).boundingBox();
  const vp = page.viewportSize();
  return box && box.y >= 0 && box.x >= 0 && box.y + box.height <= vp.height && box.x + box.width <= vp.width;
}

test("headline, sign, and locator are visible without scrolling", async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector("html[data-ready=true]");
  const story = await (await page.request.get("/data/story.json")).json();
  const b1 = story.beats[0];
  await expect(page.locator("h1")).toContainText("Northwoods");
  for (const sel of ["h1", "#sign-hero .sign__place", "#sign-hero .sign__time", "#sign-hero .sign__from", "#locator"]) {
    expect(await inViewport(page, sel), `${sel} should be inside the first screen`).toBe(true);
  }
  await expect(page.locator("#sign-hero .sign__place")).toHaveText(b1.clinic_city);
  await expect(page.locator("#sign-hero .sign__time")).toContainText(formatMinutes(b1.minutes));
  // Read aloud in words, not "hr" and "min" (FR-016).
  await expect(page.locator("#sign-hero .sign__time .visually-hidden")).toHaveText(spokenMinutes(b1.minutes));
});
