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
  // T076: the note counts tracts with no residents that are drawn and not drawn.
  const drawn = story.no_population_drawn;
  const left = story.no_population_tracts - drawn;
  await expect(method).toContainText(`${story.no_population_tracts} census tracts are water with no residents`);
  await expect(method).toContainText(`${drawn} of them are drawn with a fine hatch`);
  await expect(method).toContainText(`the other ${left} lie past the shoreline`);
  await expect(page.locator("a[download], button:has-text('Download'), a:has-text('Download')")).toHaveCount(0);
});

// T113 (FR-048): the map as text. The county table matches story.json, the clinic list names
// every clinic on the map, and the link in the state step opens the table.
test("the county table and clinic list carry the map's content", async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector("html[data-ready=true]");
  const story = await (await page.request.get("/data/story.json")).json();
  const rows = page.locator("#county-table tbody tr");
  await expect(rows).toHaveCount(72);
  const forest = story.counties.find((c) => c.county === "Forest");
  const row = page.locator("#county-table tbody tr", { has: page.locator("th", { hasText: /^Forest$/ }) });
  await expect(row.locator("td").nth(0)).toHaveText(forest.pop65.toLocaleString("en-US"));
  await expect(row.locator("td").nth(2)).toHaveText(`${forest.share65_ge90}%`);
  expect(story.counties.reduce((s, c) => s + c.pop65, 0))
    .toBe(Object.values(story.beats[2].band_pop65).reduce((s, n) => s + n, 0));
  await expect(page.locator("#clinic-list li")).toHaveCount(31);
  await expect(page.locator("#clinic-details summary")).toHaveText("Memory clinics on the map (31)");
  await expect(page.locator("#county-details")).not.toHaveAttribute("open", "");
  await page.locator('a[data-open="county-details"]').evaluate((a) => a.click());
  await expect(page.locator("#county-details")).toHaveAttribute("open", "");
});
