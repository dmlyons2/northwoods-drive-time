// T103: the layout adapts to any window. At each size the first screen fits without the sign
// covering the headline, nothing scrolls sideways, and map labels stay inside the map, clear of
// each other and of the counter, marker, and band key.
import { expect, test } from "@playwright/test";

const SIZES = [
  [320, 568], [360, 740], [430, 932], [844, 390], [768, 1024], [820, 1180],
  [1024, 768], [1280, 650], [1920, 1080], [3440, 1440],
];

test("the layout fits windows from small phones to ultrawide", async ({ page }) => {
  test.skip(page.viewportSize().width <= 760, "runs once, in the laptop project");
  test.setTimeout(180_000);
  const problems = [];
  for (const [w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto("/");
    await page.waitForSelector("html[data-finder=true]");
    await page.evaluate(() => document.fonts.ready);
    const found = await page.evaluate(async () => {
      const out = [];
      const vh = innerHeight;
      const rect = (el) => el.getBoundingClientRect();
      const hit = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
      const sign = rect(document.querySelector("#sign-hero .sign"));
      if (sign.bottom > vh + 1) out.push("first-screen sign cut off");
      if (hit(rect(document.querySelector(".first-screen__text")), sign)) out.push("sign covers the headline");
      if (document.scrollingElement.scrollWidth > innerWidth + 1) out.push("page scrolls sideways");
      const steps = [...document.querySelectorAll(".scrolly__steps .step")];
      for (const [n, frac, wait] of [[1, 0.97, 700], [2, 0.95, 1500], [3, 0.3, 2000]]) {
        const r = rect(steps[n]);
        scrollTo(0, scrollY + r.top + r.height * frac - vh / 2);
        await new Promise((res) => setTimeout(res, wait));
        const map = rect(document.getElementById("map"));
        const chips = [...document.querySelectorAll("#map .chip")].map(rect);
        const over = [document.getElementById("progress"), document.querySelector("#map .map-key")];
        if (!document.getElementById("counter").hidden) over.push(document.getElementById("counter"));
        chips.forEach((c, i) => {
          if (c.left < map.left - 1 || c.right > map.right + 1 || c.top < map.top - 1 || c.bottom > map.bottom + 1) out.push(`step ${n}: label outside the map`);
          chips.slice(i + 1).forEach((d) => { if (hit(c, d)) out.push(`step ${n}: labels overlap`); });
          over.forEach((o) => { if (o && rect(o).width && hit(c, rect(o))) out.push(`step ${n}: ${o.id || o.getAttribute("class")} covers a label`); });
        });
      }
      return out;
    });
    for (const f of found) problems.push(`${w}x${h}: ${f}`);
  }
  expect(problems).toEqual([]);
});
