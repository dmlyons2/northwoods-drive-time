// T035: no WCAG 2.2 AA violations, and reduced motion shows end states (FR-015, FR-018).
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("no axe-core violations at WCAG 2.2 AA", async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector("html[data-ready=true]");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

test("reduced motion: the drive step shows the full trip at once", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await page.waitForSelector("html[data-ready=true]");
  const story = await (await page.request.get("/data/story.json")).json();
  await page.locator('.step[data-step="1"]').evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(400);
  const mm = String(story.beats[0].minutes % 60).padStart(2, "0");
  await expect(page.locator("#clock-map .clock__readout")).toContainText(`${mm} min`);
  await context.close();
});

test("every step is reachable by keyboard", async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector("html[data-ready=true]");
  const steps = await page.locator(".step").count();
  const seen = new Set();
  for (let i = 0; i < 20 && seen.size < steps; i++) {
    await page.keyboard.press("Tab");
    const step = await page.evaluate(() => document.activeElement?.dataset?.step ?? null);
    if (step !== null) seen.add(step);
  }
  expect(seen.size).toBe(steps);
});

test("keyboard focus on the drive step plays the trip to the end", async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector("html[data-ready=true]");
  const story = await (await page.request.get("/data/story.json")).json();
  const mm = String(story.beats[0].minutes % 60).padStart(2, "0");
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("Tab");
    if ((await page.evaluate(() => document.activeElement?.dataset?.step)) === "1") break;
  }
  await expect(page.locator("#clock-map .clock__readout")).toContainText(`${mm} min`, { timeout: 8000 });
});
