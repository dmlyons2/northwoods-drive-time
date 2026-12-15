// Progress marker (T101, FR-042): four stops beside the map show which part of the story is on
// screen, and the line after the current stop fills as its step plays. It sits inside the map
// graphic, which screen readers skip; the steps themselves carry the headings.
export function createProgress(el, labels) {
  const stops = [];
  const fills = [];
  labels.forEach((label, i) => {
    const li = document.createElement("li");
    li.className = "progress__stop";
    const dot = document.createElement("span");
    dot.className = "progress__dot";
    const text = document.createElement("span");
    text.className = "progress__label";
    text.textContent = label;
    li.append(dot, text);
    el.append(li);
    stops.push(li);
    if (i < labels.length - 1) {
      const seg = document.createElement("li");
      seg.className = "progress__seg";
      const fill = document.createElement("span");
      fill.className = "progress__fill";
      seg.append(fill);
      el.append(seg);
      fills.push(fill);
    }
  });

  // `stop` is the current stop; `fill` how far its step has played, from 0 to 1.
  function set(stop, fill = 0) {
    stops.forEach((li, i) => {
      li.classList.toggle("is-done", i < stop);
      li.classList.toggle("is-current", i === stop);
    });
    fills.forEach((f, i) => {
      const v = i < stop ? 1 : i === stop ? Math.max(0, Math.min(1, fill)) : 0;
      f.style.transform = `scaleX(${v})`;
    });
  }
  set(0, 0);
  return { set };
}
