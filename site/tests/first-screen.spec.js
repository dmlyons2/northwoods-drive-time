// T024: the first screen carries the headline, clock, and locator with no scrolling (FR-001, FR-019).
import { expect, test } from "@playwright/test";

async function inViewport(page, selector) {
  const box = await page.locator(selector).boundingBox();
  const vp = page.viewportSize();
  return box && box.y >= 0 && box.x >= 0 && box.y + box.height <= vp.height && box.x + box.width <= vp.width;
}

test("headline, clock, and locator are visible without scrolling", async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector("html[data-ready=true]");
  await expect(page.locator("h1")).toContainText("Northwoods");
  for (const sel of ["h1", "#clock-hero svg", "#clock-hero .clock__readout", "#locator"]) {
    expect(await inViewport(page, sel), `${sel} should be inside the first screen`).toBe(true);
  }
  await expect(page.locator("#clock-hero .clock__readout")).toHaveText(/\d+ hr \d{2} min/);
});
