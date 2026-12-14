// Drive-time clock (T021). One full turn of the ring is one hour, so a two-hour drive
// sweeps the ring twice: the second lap is drawn on top of the first.
import { select } from "d3";

const SIZE = 120;
const R = 48;
const CIRC = 2 * Math.PI * R;

export function formatMinutes(total) {
  const m = Math.round(total);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return h ? `${h} hr ${String(mm).padStart(2, "0")} min` : `${mm} min`;
}

export function spokenMinutes(total) {
  const m = Math.round(total);
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const parts = [];
  if (h) parts.push(`${h} hour${h > 1 ? "s" : ""}`);
  if (mm || !h) parts.push(`${mm} minute${mm === 1 ? "" : "s"}`);
  return parts.join(" ");
}

export function createClock(container, { label = "" } = {}) {
  const root = select(container);
  root.selectAll("*:not(.visually-hidden)").remove();
  const svg = root
    .insert("svg", ":first-child")
    .attr("viewBox", `${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`)
    .attr("aria-hidden", "true");
  svg.append("circle").attr("class", "clock__face").attr("r", R + 9);
  svg.append("circle").attr("class", "clock__track").attr("r", R);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * Math.PI;
    svg
      .append("line")
      .attr("class", "clock__tick")
      .attr("x1", Math.sin(a) * (R - 12))
      .attr("y1", -Math.cos(a) * (R - 12))
      .attr("x2", Math.sin(a) * (R - (i % 3 ? 16 : 20)))
      .attr("y2", -Math.cos(a) * (R - (i % 3 ? 16 : 20)))
      .attr("stroke", "var(--text-secondary)")
      .attr("stroke-width", i % 3 ? 1 : 2);
  }
  const lap1 = svg.append("circle").attr("class", "clock__arc").attr("r", R)
    .attr("transform", "rotate(-90)").attr("stroke-dasharray", `0 ${CIRC}`);
  const lap2 = svg.append("circle").attr("class", "clock__arc clock__arc--lap2").attr("r", R)
    .attr("transform", "rotate(-90)").attr("stroke-dasharray", `0 ${CIRC}`)
    .attr("stroke", "#7a2e05");
  const hand = svg.append("line").attr("class", "clock__hand")
    .attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", -(R - 22));
  svg.append("circle").attr("r", 3.5).attr("fill", "var(--text-primary)");

  const readout = root.append("div").attr("class", "clock__readout").attr("aria-hidden", "true");
  const caption = root.append("div").attr("class", "clock__label").attr("aria-hidden", "true").text(label);

  function set(minutes) {
    const m = Math.max(0, minutes);
    const first = Math.min(m, 60) / 60;
    const second = Math.max(0, Math.min(m - 60, 60)) / 60;
    lap1.attr("stroke-dasharray", `${first * CIRC} ${CIRC}`);
    lap2.attr("stroke-dasharray", `${second * CIRC} ${CIRC}`);
    hand.attr("transform", `rotate(${((m % 60) / 60) * 360})`);
    readout.text(formatMinutes(m));
  }

  return {
    set,
    label(text) { caption.text(text); },
  };
}
