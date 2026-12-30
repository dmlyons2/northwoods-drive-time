// Highway-style guide signs (T064, handoff section 4). Screen readers get the guide sign as one
// sentence, with the drive time in words ("2 hours 2 minutes") where the sign shows "2 hr 02 min".
// The comparison sign repeats the step text beside it, so index.html hides it from them (T037).
import { formatMinutes, spokenMinutes } from "./format.js";

const ARROW =
  '<svg class="sign__arrow" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
  '<path d="M12 36 L36 12 M16 12 H36 V32" fill="none" stroke="currentColor" stroke-width="8" ' +
  'stroke-linecap="round" stroke-linejoin="round"/></svg>';

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

export function timeText(minutes) {
  const span = el("span", "sign__time-text");
  span.append(el("span", null, formatMinutes(minutes)), el("span", "visually-hidden", spokenMinutes(minutes)));
  span.firstChild.setAttribute("aria-hidden", "true");
  return span;
}

function frame(size) {
  const outer = el("div", `sign${size ? ` sign--${size}` : ""}`);
  const inner = el("div", "sign__inner");
  outer.append(inner);
  return [outer, inner];
}

// Nearest-clinic sign: eyebrow, city with arrow, divider, drive time, and where it is from.
// `from` may be a string or [wide, narrow] when phones get a shorter line.
export function guideSign({ eyebrow, place, minutes, from, size = "" }) {
  const [outer, inner] = frame(size);
  inner.append(el("p", "sign__eyebrow", eyebrow));
  const placeEl = el("p", "sign__place");
  placeEl.append(el("span", null, place));
  placeEl.insertAdjacentHTML("beforeend", ARROW);
  inner.append(placeEl);
  const rule = el("div", "sign__rule");
  rule.setAttribute("aria-hidden", "true");
  inner.append(rule);
  const time = el("p", "sign__time");
  time.append(timeText(minutes));
  inner.append(time);
  const fromEl = el("p", "sign__from");
  if (Array.isArray(from)) {
    fromEl.append(el("span", "only-wide", from[0]), el("span", "only-narrow", from[1]));
  } else {
    fromEl.textContent = from;
  }
  inner.append(fromEl);
  inner.setAttribute("aria-hidden", "true");
  const fromText = Array.isArray(from) ? from[0] : from;
  outer.prepend(el("p", "visually-hidden", `${eyebrow}: ${place}, ${spokenMinutes(minutes)} ${fromText}.`));
  return outer;
}

// Beat two: one eyebrow, then rows of place and drive time.
export function compareSign({ eyebrow, rows }) {
  const [outer, inner] = frame("small");
  inner.append(el("p", "sign__eyebrow", eyebrow));
  const list = el("dl", "sign__rows");
  for (const { label, minutes } of rows) {
    const dt = el("dt", null, label);
    const dd = el("dd", "sign__row-time");
    dd.append(timeText(minutes));
    list.append(dt, dd);
  }
  inner.append(list);
  return outer;
}

// Beat three: one large number and what it counts.
export function statSign({ number, text }) {
  const [outer, inner] = frame("small");
  inner.classList.add("sign__inner--stat");
  // The digits may count up (FR-035); screen readers get the final number only (FR-038).
  // One paragraph, so the number and its sentence are read together (T105).
  const line = el("p", "sign__stat-line");
  const stat = el("span", "sign__stat");
  const digits = el("span", "sign__stat-digits", number);
  digits.setAttribute("aria-hidden", "true");
  stat.append(digits, el("span", "visually-hidden", number));
  line.append(stat, " ", el("span", "sign__stat-text", text));
  inner.append(line);
  return outer;
}

export function mount(container, sign) {
  container.replaceChildren(sign);
}
