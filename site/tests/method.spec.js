// T041: sources, method, and no download control (FR-011, FR-020).
import { expect, test } from "@playwright/test";

test("method and sources are complete", async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector("html[data-ready=true]");
  const story = await (await page.request.get("/data/story.json")).json();
  const sources = await (await page.request.get("/data/sources.json")).json();
  await expect(page.locator("#sources li")).toHaveCount(sources.length);
  for (const s of sources) {
    expect(s.url, `${s.name} has a web address`).toMatch(/^https:\/\//);
    expect(s.retrieved, `${s.name} has a retrieval date`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await expect(page.locator(`#sources a[href="${s.url}"]`).first()).toBeVisible();
  }
  const method = page.locator("#method");
  await expect(method).toContainText(String(story.calibration.factor));
  for (const county of story.northwoods_counties) await expect(method).toContainText(county);
  await expect(method).toContainText("OpenStreetMap contributors");
  await expect(page.locator("a[download], button:has-text('Download'), a:has-text('Download')")).toHaveCount(0);
});
