// Page wiring (T019, T033, T034, T039). Loads only the pipeline's story data files.
import { setupBeats } from "./beats.js";
import { createFinder } from "./finder.js";
import { createClock } from "./clock.js";
import { buildCopy } from "./copy.js";
import { BAND_LABELS, createStoryMap, drawLocator } from "./map.js";

const DATA = `${import.meta.env.BASE_URL}data/`;

async function load(name) {
  const res = await fetch(DATA + name);
  if (!res.ok) throw new Error(`Could not load ${name} (HTTP ${res.status})`);
  return res.json();
}

function bindText(copy) {
  for (const el of document.querySelectorAll("[data-bind]")) {
    const key = el.dataset.bind;
    if (copy[key] != null) el.textContent = copy[key];
  }
  for (const el of document.querySelectorAll("[data-bind-html]")) {
    const key = el.dataset.bindHtml;
    if (copy[key] != null) el.innerHTML = copy[key];
  }
}

function renderSources(sources) {
  const list = document.getElementById("sources");
  list.replaceChildren(
    ...sources.map((s) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = s.url;
      a.textContent = s.name;
      li.append(a, `. ${s.publisher}. ${s.vintage}. Retrieved ${s.retrieved}.`);
      return li;
    }),
  );
}

function renderLegend(el) {
  el.innerHTML =
    '<strong>Drive to the nearest memory clinic</strong><ul>' +
    Object.entries(BAND_LABELS)
      .map(([band, text]) => `<li><span class="swatch" style="background:var(--band-${band})"></span>${text}</li>`)
      .join("") +
    '<li><span class="swatch swatch--clinic"></span>Memory clinic</li></ul>';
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
  renderSources(sources);

  const hero = createClock(document.getElementById("clock-hero"), {
    label: `${story.beats[0].origin_label} to ${story.beats[0].clinic_city}`,
  });
  hero.set(story.beats[0].minutes);
  drawLocator(document.getElementById("locator"), context, story.northwoods_counties);

  // Steps are focusable so a keyboard user can move through the story with Tab (FR-018).
  for (const step of document.querySelectorAll(".step")) step.tabIndex = 0;

  document.documentElement.dataset.firstScreen = "true";

  const [tracts, r1, r2] = await Promise.all([
    load("tracts.topojson"),
    load("route-beat1.geojson"),
    load("route-beat2.geojson"),
  ]);
  const legendEl = document.getElementById("legend");
  renderLegend(legendEl);
  const map = createStoryMap(document.getElementById("map"), {
    context, tracts, routes: [r1, r2], story, tooltipEl: document.getElementById("tooltip"), legendEl,
  });
  const clock = createClock(document.getElementById("clock-map"));
  const beats = setupBeats({ map, clock, legendEl, story });
  document.documentElement.dataset.ready = "true";

  // Find your town loads last, so it never slows the story (FR-027).
  const places = await load("places.json");
  createFinder({
    input: document.getElementById("finder-input"),
    list: document.getElementById("finder-list"),
    status: document.getElementById("finder-status"),
    result: document.getElementById("finder-result"),
    data: places,
    onPick: (place, clinic) => beats.setPick(place, clinic),
  });
  document.documentElement.dataset.finder = "true";
}

main().catch(showError);
