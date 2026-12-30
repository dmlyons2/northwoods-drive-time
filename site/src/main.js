// Page wiring (T019, T033, T034, T039, T064 to T070). Loads only the pipeline's story data files.
// Overpass is bundled with the page, so no font request leaves the site (contract page.md).
import "@fontsource/overpass/400.css";
import "@fontsource/overpass/600.css";
import "@fontsource/overpass/700.css";
import "@fontsource/overpass/800.css";
import { reducedMotion, setupBeats } from "./beats.js";
import { formatMinutes } from "./format.js";
import { countUp, gsapOrNull, loadMotion, onEnterView } from "./motion.js";
import { buildCopy } from "./copy.js";
import { createCounter } from "./counter.js";
import { createFinder } from "./finder.js";
import { BAND_LABELS, createStoryMap, drawLocator } from "./map.js";
import { createProgress } from "./progress.js";
import { compareSign, guideSign, mount, statSign } from "./sign.js";
import { feature } from "topojson-client";

const DATA = `${import.meta.env.BASE_URL}data/`;

async function load(name) {
  const res = await fetch(DATA + name);
  if (!res.ok) throw new Error(`Could not load ${name} (HTTP ${res.status})`);
  return res.json();
}

// The road route for a finder place (FR-045, T107): one small file, named by the place's position
// in places.json. A route that is missing, slow, or for another place (a stale cache after a
// deploy) gives null, and the map falls back to the straight line.
async function roadFor(place) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 2500);
  try {
    const res = await fetch(`${DATA}routes/${place._i}.json`, { signal: ctl.signal });
    if (!res.ok) return null;
    const r = await res.json();
    return r.name === place.name && r.county === place.county && r.c?.length > 1 ? r : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function bindText(copy) {
  for (const el of document.querySelectorAll("[data-bind]")) {
    const key = el.dataset.bind;
    if (typeof copy[key] === "string") el.textContent = copy[key];
  }
  for (const el of document.querySelectorAll("[data-bind-html]")) {
    const key = el.dataset.bindHtml;
    if (copy[key] != null) el.innerHTML = copy[key];
  }
}

// The map as text (T113, FR-048): the county table from story.json, and the clinics on the map
// in a list, since their names otherwise show only on hover.
function renderCountyTable(counties) {
  const body = document.querySelector("#county-table tbody");
  body.replaceChildren(...counties.map((c) => {
    const tr = document.createElement("tr");
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = c.county;
    const cells = [c.pop65.toLocaleString("en-US"), c.median65_minutes == null ? "" : formatMinutes(c.median65_minutes),
      c.share65_ge90 == null ? "" : `${c.share65_ge90}%`];
    tr.append(th, ...cells.map((v) => { const td = document.createElement("td"); td.className = "num"; td.textContent = v; return td; }));
    return tr;
  }));
}

function renderClinicList(context, copy) {
  const clinics = feature(context, context.objects.clinics).features.map((f) => f.properties)
    .sort((a, b) => a.city.localeCompare(b.city) || a.name.localeCompare(b.name));
  document.querySelector('[data-bind="clinic_summary"]').textContent = copy.clinic_summary(clinics.length);
  document.getElementById("clinic-list").replaceChildren(...clinics.map((c) => {
    const li = document.createElement("li");
    li.textContent = `${c.city}: ${c.name}`;
    return li;
  }));
}

// A link to a closed section opens it, so the reader lands on the content, not a summary line.
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-open]");
  if (a) document.getElementById(a.dataset.open).open = true;
});

// Each source: its linked name, then publisher, vintage, and retrieval date (handoff 5.5).
function renderSources(sources) {
  const list = document.getElementById("sources");
  list.replaceChildren(
    ...sources.map((s) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = s.url;
      a.textContent = s.name;
      const meta = document.createElement("span");
      meta.className = "sources__meta";
      meta.textContent = `${s.publisher}. ${s.vintage}. Retrieved ${s.retrieved}.`;
      li.append(a, " ", meta);
      return li;
    }),
  );
}

// "A composite story." in bold, then the rest of the approved label (handoff 5.2).
function boldFirstSentence(el) {
  const [first, ...rest] = el.textContent.split(/(?<=\.)\s+/);
  if (!rest.length) return;
  const strong = document.createElement("strong");
  strong.textContent = first;
  el.replaceChildren(strong, ` ${rest.join(" ")}`);
}

// The hatch entry shows only when the map draws a tract with no residents (T076).
// The legend doubles as a distribution: each band's bar is its share of people 65 and older
// (T082), so the small 90-minute band reads as small and its count stays legible.
function renderLegend(el, story, counts) {
  const pop = story.beats[2].band_pop65;
  const max = pop ? Math.max(...Object.values(pop)) : 0;
  // The visible count may count up (FR-036). Screen readers get each row as one sentence with the
  // final count: as separate pieces, VoiceOver ran the end of one count into the next band's label.
  const bar = (band) => pop
    ? `<span class="legend__bar" style="--w:${Math.max(2, (100 * pop[band]) / max).toFixed(1)}%"></span>` +
      `<span class="legend__count" aria-hidden="true" data-value="${pop[band]}">${counts[band]}</span>`
    : "";
  const label = (band, text) => pop
    ? `<span class="visually-hidden">${text}: ${counts[band]} people 65 and older.</span>` +
      `<span class="legend__label" aria-hidden="true">${text}</span>`
    : `<span class="legend__label">${text}</span>`;
  el.innerHTML =
    '<p class="legend__title">Drive to the nearest memory clinic' +
    (pop ? '<span class="legend__unit">People 65 and older</span>' : "") + "</p><ul>" +
    Object.entries(BAND_LABELS)
      .map(([band, text]) => `<li class="legend__row"><span class="swatch" style="background:var(--band-${band})"></span>` +
        `${label(band, text)}${bar(band)}</li>`)
      .join("") +
    '<li><span class="swatch swatch--clinic"></span><span class="legend__label">Memory clinic in the Wisconsin Alzheimer\'s Institute network, open to the public</span></li></ul>';
}

function showError(err) {
  const p = document.createElement("p");
  p.className = "noscript";
  p.setAttribute("role", "alert");
  p.textContent = `The story data could not load. ${err.message}`;
  document.querySelector("main").prepend(p);
}

async function main() {
  // Draw the first screen from its own files, then fetch the map files. The tract map is the
  // largest file and is not needed until beat 3, so it must not slow the first screen (SC-004).
  const [story, sources, context] = await Promise.all([
    load("story.json"),
    load("sources.json"),
    load("context.topojson"),
  ]);
  const copy = buildCopy(story);
  bindText(copy);
  boldFirstSentence(document.querySelector(".composite-label"));
  renderSources(sources);
  renderCountyTable(story.counties ?? []);
  renderClinicList(context, copy);

  mount(document.getElementById("sign-hero"), guideSign(copy.hero_sign));
  drawLocator(document.getElementById("locator"), context, story.northwoods_counties);
  fitFirstScreen();
  document.fonts.ready.then(fitFirstScreen);
  let fitFrame = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(fitFrame);
    fitFrame = requestAnimationFrame(fitFirstScreen);
  });

  // Steps are focusable so a keyboard user can move through the story with Tab (FR-018).
  for (const step of document.querySelectorAll(".step")) step.tabIndex = 0;

  document.documentElement.dataset.firstScreen = "true";

  mount(document.getElementById("sign-compare"), compareSign(copy.compare_sign));
  if (copy.stat_sign) mount(document.getElementById("sign-stat"), statSign(copy.stat_sign));
  renderLegend(document.getElementById("legend"), story, copy.legend_counts);

  // GSAP loads with the map files, after the first screen is drawn (FR-038). If it fails, the
  // story still works without motion.
  const [tracts, r1, r2] = await Promise.all([
    load("tracts.topojson"),
    load("route-beat1.geojson"),
    load("route-beat2.geojson"),
    loadMotion().catch(() => null),
  ]);
  const finderCard = document.querySelector(".finder");
  const map = createStoryMap(document.getElementById("map"), {
    context, tracts, routes: [r1, r2], story, tooltipEl: document.getElementById("tooltip"),
    finderInset: () => finderCard.offsetHeight,
  });
  const counter = createCounter(document.getElementById("counter"), copy.counter);
  const progress = createProgress(document.getElementById("progress"), copy.progress_stops);
  const cue = { el: document.getElementById("drive-cue"), ...copy.drive_cue };
  const beats = setupBeats({ map, counter, story, progress, cue, onBeatThree: flyCounter });
  setupNumberMotion(story);
  document.documentElement.dataset.ready = "true";

  // Find your town loads last, so it never slows the story (FR-027).
  const places = await load("places.json");
  const signSlot = document.getElementById("sign-finder");
  const finderStep = document.querySelector(".step--finder");
  const phone = window.matchMedia("(max-width: 760px)");
  const compareLine = document.getElementById("finder-compare");
  let pickSeq = 0;
  createFinder({
    input: document.getElementById("finder-input"),
    list: document.getElementById("finder-list"),
    status: document.getElementById("finder-status"),
    result: document.getElementById("finder-result"),
    data: places,
    onPick: (place, clinic) => {
      mount(signSlot, guideSign({
        eyebrow: copy.hero_sign.eyebrow,
        place: clinic.city,
        minutes: place.minutes,
        from: `by car from ${place.name}, ${place.county} County`,
        size: "small",
      }));
      signSlot.hidden = false;
      compareLine.hidden = false;
      riseSign(signSlot, place.minutes);
      finderStep.classList.add("has-pick");
      // The newest pick wins if an earlier route arrives late.
      const seq = ++pickSeq;
      roadFor(place).then((road) => { if (seq === pickSeq) beats.setPick(place, clinic, road); });
      // On phones, bring the card's bottom edge to the bottom of the screen so the map shows
      // above it (T077). Focus stays in the field.
      if (phone.matches) {
        requestAnimationFrame(() => finderCard.scrollIntoView({
          block: "end", behavior: reducedMotion() ? "auto" : "smooth",
        }));
      }
    },
    onClear: () => {
      signSlot.hidden = true;
      compareLine.hidden = true;
      finderStep.classList.remove("has-pick");
    },
  });
  document.documentElement.dataset.finder = "true";
}

// The first screen must fit the window, whatever its size (FR-001, T103). Once the sign is drawn,
// measure the first screen and, if it runs past one screen, scale the headline, sign, and locator
// down in small steps until it fits, but never below 60%.
function fitFirstScreen() {
  const fs = document.querySelector(".first-screen");
  const root = document.documentElement;
  let fit = 1;
  root.style.setProperty("--fit", "1");
  const target = parseFloat(getComputedStyle(fs).minHeight) || window.innerHeight;
  while (fs.getBoundingClientRect().height > target + 1 && fit > 0.6) {
    fit = Math.round((fit - 0.04) * 100) / 100;
    root.style.setProperty("--fit", String(fit));
  }
  root.dataset.fit = String(fit);
}

// The finder's sign rises out of the search field and its minutes roll up (FR-035, FR-037).
function riseSign(slot, minutes) {
  const g = gsapOrNull();
  if (!g) return;
  g.fromTo(slot.firstElementChild, { y: -18, scaleY: 0.9, transformOrigin: "50% 0%", autoAlpha: 0 },
    { y: 0, scaleY: 1, autoAlpha: 1, duration: 0.45, ease: "power2.out", clearProps: "all" });
  const digits = slot.querySelector(".sign__time-text > [aria-hidden]");
  if (digits) countUp(digits, minutes, { format: formatMinutes, duration: 0.9 });
}

// At beat three the "On the road" counter joins the map's Northwoods label (FR-035, T097): a copy
// shrinks onto the label while the bands fill, then fades as the label appears. The move stays
// on the map, where the reader is looking. The real counter is already hidden.
function flyCounter(from, bands) {
  const g = gsapOrNull();
  const target = document.querySelector("#map .chip--northwoods");
  if (!g || !from || !target) return;
  const to = target.getBoundingClientRect();
  if (to.bottom < 0 || to.top > window.innerHeight || !to.height) return;
  // The labels fade in over the last 0.3 s of the band fill.
  const labelsAt = bands ? Math.max(0.6, bands.duration() - 0.3) : 0.9;
  const k = to.height / from.height;
  const ghost = document.getElementById("counter").cloneNode(true);
  ghost.removeAttribute("id");
  ghost.hidden = false;
  ghost.setAttribute("aria-hidden", "true");
  ghost.classList.add("counter--ghost");
  Object.assign(ghost.style, {
    position: "fixed", left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`,
    height: `${from.height}px`, margin: "0", zIndex: "20", transformOrigin: "0 0",
  });
  document.body.append(ghost);
  // One scale for both axes, so the digits keep their shape, centered on the label.
  g.to(ghost, {
    x: to.left + to.width / 2 - (from.left + (from.width * k) / 2),
    y: to.top + to.height / 2 - (from.top + (from.height * k) / 2),
    scale: k, duration: labelsAt, ease: "power2.inOut",
  });
  g.to(ghost, { autoAlpha: 0, duration: 0.3, delay: labelsAt, onComplete: () => ghost.remove() });
}

// The stat number and the legend count up when they come into view (FR-035, FR-036).
function setupNumberMotion(story) {
  const fmt = (v) => (Math.round(v / 100) * 100).toLocaleString("en-US");
  const stat = document.querySelector("#sign-stat .sign__stat-digits");
  const pop = story.beats[2].pop65_ge90;
  if (stat && pop != null) onEnterView(stat, () => countUp(stat, pop, { format: fmt, duration: 1.4 }), 0.6);
  const legend = document.getElementById("legend");
  if (!legend.querySelector(".legend__bar")) return;
  onEnterView(legend, () => {
    const g = gsapOrNull();
    if (g) g.fromTo(legend.querySelectorAll(".legend__bar"), { scaleX: 0, transformOrigin: "0% 50%" },
      { scaleX: 1, duration: 0.9, ease: "power2.out", stagger: 0.12, clearProps: "transform" });
    for (const c of legend.querySelectorAll(".legend__count")) {
      countUp(c, Number(c.dataset.value), { format: fmt, duration: 0.9 });
    }
  }, 0.5);
}

main().catch(showError);
