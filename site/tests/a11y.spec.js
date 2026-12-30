// T035: no WCAG 2.2 AA violations, and reduced motion shows end states (FR-015, FR-018).
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { clockMinutes } from "../src/format.js";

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
  await expect(page.locator("#counter .counter__value")).toHaveText(clockMinutes(story.beats[0].minutes));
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
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("Tab");
    if ((await page.evaluate(() => document.activeElement?.dataset?.step)) === "1") break;
  }
  await expect(page.locator("#counter .counter__value")).toHaveText(clockMinutes(story.beats[0].minutes), { timeout: 8000 });
});

// T096 (FR-038): with reduced motion, every animated view shows its end state at once.
test("reduced motion: the race, the numbers, and the finder show end states at once", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await page.waitForSelector("html[data-finder=true]");
  const story = await (await page.request.get("/data/story.json")).json();
  const madison = story.beats[1];
  await page.locator('.step[data-step="2"]').evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(300);
  await expect(page.locator("#map .chip").filter({ hasText: "arrived" })).toHaveCount(1);
  await expect(page.locator("#counter .counter__value")).toHaveText(clockMinutes(story.beats[0].minutes));
  expect(await page.locator("#map .world").getAttribute("transform")).toBeNull();
  const stat = page.locator("#sign-stat .sign__stat-digits");
  await stat.scrollIntoViewIfNeeded();
  const final = await page.locator("#sign-stat .sign__stat .visually-hidden").textContent();
  await expect(stat).toHaveText(final);
  await page.locator("#finder-input").fill("Rhinelander");
  await page.locator("#finder-input").press("ArrowDown");
  await page.locator("#finder-input").press("Enter");
  expect(await page.locator("#map .world").getAttribute("transform")).toBeNull();
  await expect(page.locator("#map .pick-road")).toHaveCount(1);
  await context.close();
});

// FR-038: screen readers get final values only, never the digits mid-count.
test("animated numbers are hidden from screen readers and carry their final value", async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector("html[data-ready=true]");
  for (const sel of ["#sign-stat .sign__stat-digits", "#legend .legend__count"]) {
    await expect(page.locator(sel).first()).toHaveAttribute("aria-hidden", "true");
  }
  const stat = page.locator("#sign-stat .sign__stat");
  await expect(stat.locator(".visually-hidden")).toHaveText(/^\d{1,3}(,\d{3})*$/);
  // T105: the number and its sentence are one paragraph, read together, not a lone large number.
  await expect(page.locator("#sign-stat p")).toHaveCount(1);
  await expect(page.locator("#sign-stat")).toMatchAriaSnapshot("- paragraph: /\\d{1,3}(,\\d{3})* people .*/");
  // Each legend row reads as one sentence, so a count never runs into the next band's label (T037).
  const rows = page.locator("#legend .legend__row");
  await expect(rows).toHaveCount(4);
  for (const row of await rows.all()) {
    await expect(row).toMatchAriaSnapshot("- listitem: /^(Under|\\d+) .*minutes.* \\d{1,3}(,\\d{3})* people 65 and older\\.$/");
  }
});

// T040: the credits name the libraries, and licenses.txt ships with each bundled library's license.
test("credits name the libraries and link to their licenses", async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector("html[data-ready=true]");
  const link = page.getByRole("link", { name: "Software licenses" });
  await expect(link).toHaveAttribute("href", "licenses.txt");
  const text = await (await page.request.get("/licenses.txt")).text();
  for (const lib of ["@fontsource/overpass", "d3-geo", "gsap", "scrollama", "topojson-client"]) {
    expect(text).toContain(`## ${lib} `);
  }
  expect(text).toContain("SIL OPEN FONT LICENSE");
  // The public repository and the AI-use log it holds are one click away.
  await expect(page.getByRole("link", { name: "Code and data on GitHub" }))
    .toHaveAttribute("href", "https://github.com/dmlyons2/northwoods-drive-time");
  await expect(page.getByRole("link", { name: "full log" }))
    .toHaveAttribute("href", /northwoods-drive-time\/blob\/main\/specs\/001-northwoods-drive-time-story\/ai-use\.md$/);
});
