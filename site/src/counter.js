// The "On the road" counter (T066, handoff section 5.2): a small barn-red sign on the route map
// that counts the drive in hours and minutes. It sits in the map graphic, which is hidden from
// screen readers; the steps' text carries the same numbers (FR-016).
import { clockMinutes } from "./format.js";

export function createCounter(container, { eyebrow, unit }) {
  container.innerHTML = "";
  const inner = document.createElement("div");
  inner.className = "counter__inner";
  const top = document.createElement("p");
  top.className = "counter__eyebrow";
  top.textContent = eyebrow;
  const value = document.createElement("p");
  value.className = "counter__value";
  const bottom = document.createElement("p");
  bottom.className = "counter__unit";
  bottom.textContent = unit;
  inner.append(top, value, bottom);
  container.append(inner);
  return {
    el: container,
    set(minutes) { value.textContent = clockMinutes(minutes); },
    show(visible) { container.hidden = !visible; },
  };
}
