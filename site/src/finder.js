// Find your town (T058, FR-023 to FR-026). An ARIA 1.2 combobox over places.json. The search
// runs here in the browser: nothing typed is sent anywhere, stored, or put in the address.
import { spokenMinutes } from "./format.js";
import { BAND_LABELS } from "./map.js";

const MAX_OTHERS = 8; // shown after every exact-name match, so a shared name lists all counties

export function normalize(s) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\b(town|city|village) of\s+/g, "")
    .replace(/\bsaint\b/g, "st")
    .replace(/[.'’]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function placeLabel(p) {
  return `${p.name} (${p.kind}), ${p.county} County`;
}

export function resultText(p, clinic, border = null) {
  return (
    `From the ${p.kind} of ${p.name}, ${p.county} County, the nearest memory clinic open to the ` +
    `public is ${clinic.name} in ${clinic.city}, about ${spokenMinutes(p.minutes)} away by car. ` +
    `On the map, that is ${BAND_LABELS[p.band].toLowerCase()}.` +
    (border ? ` ${borderText(border)}` : "")
  );
}

// Near the state line a clinic in Minnesota or Michigan can be closer than the Wisconsin
// network clinic (T078). The pipeline marks those places; the page names the closer clinic.
export function borderText(b) {
  return (
    `A clinic across the state line is closer: ${b.name} in ${b.city}, ${b.state}, about ` +
    `${spokenMinutes(b.minutes)} away. It is not in the Wisconsin Alzheimer's Institute network ` +
    "that this story maps."
  );
}

export function borderFor(p, data) {
  if (!p.border) return null;
  const [i, minutes] = p.border;
  return { ...data.border_clinics[i], minutes };
}

// Exact name matches first (all of them), then names that start with the query, then names
// with a later word that starts with it.
export function search(places, query) {
  const q = normalize(query);
  if (!q) return [];
  const exact = [];
  const starts = [];
  const words = [];
  for (const p of places) {
    const n = p._norm;
    if (n === q) exact.push(p);
    else if (n.startsWith(q)) starts.push(p);
    else if (n.includes(" " + q)) words.push(p);
  }
  return [...exact, ...[...starts, ...words].slice(0, MAX_OTHERS)];
}

// The pick shows as a sign (handoff 5.4). The sentence stays in the live region for screen
// readers, and shows on screen only when nothing matched.
export function createFinder({ input, list, status, result, data, onPick, onClear = () => {} }) {
  const places = data.places.map((p) => ({ ...p, _norm: normalize(p.name) }));
  let matches = [];
  let active = -1;

  function close() {
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    active = -1;
  }

  function highlight(i) {
    active = i;
    for (const [j, li] of [...list.children].entries()) li.setAttribute("aria-selected", String(j === i));
    if (i >= 0) {
      const li = list.children[i];
      input.setAttribute("aria-activedescendant", li.id);
      li.scrollIntoView({ block: "nearest" });
    } else {
      input.removeAttribute("aria-activedescendant");
    }
  }

  function pick(p) {
    input.value = placeLabel(p);
    close();
    result.classList.add("visually-hidden");
    const border = borderFor(p, data);
    result.textContent = resultText(p, data.clinics[p.clinic], border);
    onPick(p, data.clinics[p.clinic], border);
  }

  function update() {
    matches = search(places, input.value);
    list.replaceChildren(
      ...matches.map((p, i) => {
        const li = document.createElement("li");
        li.id = `finder-option-${i}`;
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", "false");
        li.textContent = placeLabel(p);
        // pointerdown keeps focus in the input, so the pick happens before any blur.
        li.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          pick(p);
        });
        return li;
      }),
    );
    const q = input.value.trim();
    if (!q) {
      status.textContent = "";
      close();
      return;
    }
    if (!matches.length) {
      close();
      status.textContent = "";
      onClear();
      result.classList.remove("visually-hidden");
      result.textContent =
        `No Wisconsin city, village, or town matches "${q}". If you live outside a city or ` +
        "village, try the name of your town.";
      return;
    }
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
    highlight(-1);
    status.textContent = `${matches.length} ${matches.length === 1 ? "place matches" : "places match"}. Use the arrow keys to choose.`;
  }

  input.addEventListener("input", update);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (list.hidden && matches.length) {
        list.hidden = false;
        input.setAttribute("aria-expanded", "true");
      }
      if (matches.length) highlight((active + 1) % matches.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (matches.length) highlight(active <= 0 ? matches.length - 1 : active - 1);
    } else if (e.key === "Enter") {
      if (!list.hidden && matches.length) {
        e.preventDefault();
        pick(matches[active >= 0 ? active : 0]);
      }
    } else if (e.key === "Escape") {
      if (!list.hidden) {
        e.preventDefault();
        close();
      }
    }
  });
  input.addEventListener("blur", close);
  input.disabled = false;
  input.placeholder = "For example, Rhinelander";
}
