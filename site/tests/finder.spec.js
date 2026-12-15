// T060: find your town (FR-023 to FR-027). Every expected value comes from places.json.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { formatMinutes, spokenMinutes } from "../src/format.js";

async function ready(page) {
  await page.goto("/");
  await page.waitForSelector("html[data-finder=true]");
  return (await page.request.get("/data/places.json")).json();
}

async function tabToFinder(page) {
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press("Tab");
    if ((await page.evaluate(() => document.activeElement?.id)) === "finder-input") return;
  }
  throw new Error("Tab never reached the finder");
}

test("a shared name lists every county", async ({ page }) => {
  const data = await ready(page);
  const lincolns = data.places.filter((p) => p.name === "Lincoln");
  expect(lincolns.length).toBeGreaterThan(1);
  await page.locator("#finder-input").fill("Lincoln");
  const options = page.locator("#finder-list [role=option]");
  for (const p of lincolns) {
    await expect(options.filter({ hasText: `Lincoln (${p.kind}), ${p.county} County` })).toHaveCount(1);
  }
});

test("the whole flow works by keyboard and matches places.json", async ({ page }) => {
  const data = await ready(page);
  const place = data.places.find((p) => p.name === "Rhinelander" && p.kind === "city");
  const clinic = data.clinics[place.clinic];
  await tabToFinder(page);
  await page.keyboard.type("Rhinelander");
  await expect(page.locator("#finder-input")).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#finder-input")).toHaveAttribute("aria-activedescendant", "finder-option-0");
  await page.keyboard.press("Enter");
  const result = page.locator("#finder-result");
  await expect(result).toContainText(`city of Rhinelander, ${place.county} County`);
  await expect(result).toContainText(`${clinic.name} in ${clinic.city}`);
  await expect(result).toContainText(spokenMinutes(place.minutes));
  const sign = page.locator("#sign-finder");
  await expect(sign).toBeVisible();
  await expect(sign.locator(".sign__place")).toHaveText(clinic.city);
  await expect(sign.locator(".sign__time")).toContainText(formatMinutes(place.minutes));
  await expect(page.locator("#finder-compare")).toBeVisible();
  await expect(page.locator("#map .place-marker")).toHaveCount(1);
  await expect(page.locator("#map .clinic--picked")).toHaveCount(1);
});

test("typing sends nothing and leaves the address alone", async ({ page }) => {
  await ready(page);
  const url = page.url();
  const requests = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.locator("#finder-input").fill("Zzqxv");
  await page.locator("#finder-input").press("Enter");
  await page.waitForTimeout(300);
  expect(requests.filter((u) => u.toLowerCase().includes("zzqxv"))).toEqual([]);
  expect(page.url()).toBe(url);
  await expect(page.locator("#finder-result")).toContainText("No Wisconsin city, village, or town matches");
});

test("no axe-core violations with matches open", async ({ page }) => {
  await ready(page);
  await page.locator(".step[data-step=\"4\"]").scrollIntoViewIfNeeded();
  await page.locator("#finder-input").fill("Mad");
  await expect(page.locator("#finder-list")).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});

test("on a phone the picked place and its clinic stay above the finder card", async ({ page }) => {
  test.skip(page.viewportSize().width > 760, "phone layout only (T077)");
  await ready(page);
  for (const name of ["Rhinelander", "Kenosha"]) {
    await page.locator("#finder-input").fill(name);
    await page.locator("#finder-input").press("ArrowDown");
    await page.locator("#finder-input").press("Enter");
    await page.waitForTimeout(1000); // the card scrolls into place
    const card = await page.locator(".finder").boundingBox();
    for (const sel of ["#map .place-marker", "#map .clinic--picked"]) {
      const mark = await page.locator(sel).boundingBox();
      expect(mark.y + mark.height, `${sel} for ${name} is above the card`).toBeLessThan(card.y);
      expect(mark.y, `${sel} for ${name} is on screen`).toBeGreaterThan(0);
    }
    await expect(page.locator("#finder-input")).toBeFocused();
  }
});

// T107, FR-045: a pick draws the road from the place to its clinic, from the route file named by
// the place's position in places.json; without that file, the labeled straight line stands in.
async function pickPlace(page, name) {
  await page.locator("#finder-input").scrollIntoViewIfNeeded();
  await page.locator("#finder-input").fill(name);
  await page.locator("#finder-input").press("ArrowDown");
  await page.locator("#finder-input").press("Enter");
}

test("a pick draws the road to the clinic", async ({ page }) => {
  const data = await ready(page);
  const i = data.places.findIndex((p) => p.name === "Rhinelander" && p.kind === "city");
  const route = await (await page.request.get(`/data/routes/${i}.json`)).json();
  expect([route.name, route.county]).toEqual([data.places[i].name, data.places[i].county]);
  await pickPlace(page, "Rhinelander");
  await expect(page.locator("#map .pick-road")).toHaveCount(1);
  await expect(page.locator("#map .pick-line")).toHaveCount(0);
  await expect(page.locator("#map .pick-note")).toHaveCount(0);
});

test("without its route file, a pick falls back to the labeled straight line", async ({ page }) => {
  await page.route("**/data/routes/**", (r) => r.fulfill({ status: 404, body: "" }));
  await ready(page);
  await pickPlace(page, "Rhinelander");
  await expect(page.locator("#map .pick-line")).toHaveCount(1);
  await expect(page.locator("#map .pick-note")).toHaveText("Straight line, not the road");
  await expect(page.locator("#map .pick-road")).toHaveCount(0);
});
