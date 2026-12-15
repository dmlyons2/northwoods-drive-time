// Scroll beats (T026 to T028, T031, T090 to T093, T098 to T101). Steps: 0 sets up the trip,
// 1 drives it with scroll progress, 2 zooms out and races Madison with scroll progress, 3 fills
// in the state, 4 is the finder. Reduced motion shows each end state at once (FR-015, FR-038).
import scrollama from "scrollama";
import { gsapOrNull, reducedMotion } from "./motion.js";

export { reducedMotion };

// Steps that play with scroll, and the share of each step's scroll at which they finish, so the
// full trip shows before the next step arrives (FR-032, FR-033).
const SCRUB_END = { 1: 0.85, 2: 0.7 };
// A keyboard user who tabs to a scroll-played step does not scroll through it, so it plays on
// its own over this long (FR-018).
const AUTOPLAY_MS = { 1: 4000, 2: 2500 };
// The zoom out from the route to the state, in seconds (FR-034, amended T098).
const ZOOM_S = 0.6;
// The step that triggers a beat sits at the middle of the screen (FR-041).
// On phones the cards show only below the map panel (T112), so a step starts lower on the screen.
const OFFSET = window.matchMedia("(max-width: 760px)").matches ? 0.8 : 0.5;
// Step to progress-marker stop: the trip has two steps.
const STOP = [0, 0, 1, 2, 3];

export function setupBeats({ map, counter, story, progress, cue, onBeatThree = () => {} }) {
  const [beat1] = story.beats;
  const altEl = document.getElementById("map-alt");
  const scrolly = document.querySelector(".scrolly");
  const steps = [...document.querySelectorAll(".scrolly__steps .step")];
  let pick = null; // the finder's chosen place and clinic (T059)

  function alt(step) {
    // The map's text alternative follows the beat on screen (FR-016).
    altEl.textContent = step === 4 && pick
      ? `${story.alt_text.beat3} Marked: ${pick.place.name}, ${pick.place.county} County, and ` +
        `${pick.clinic.name} in ${pick.clinic.city}.`
      : story.alt_text[step === 0 ? "beat1" : `beat${Math.min(step, 3)}`];
  }

  // The "On the road" counter belongs to the drive (FR-003): it starts at 0:00, counts with the
  // route, runs again with the race, and holds the full trip through the Madison comparison.
  let counterOn = false;
  function counterFor(step, p) {
    const on = step <= 2;
    if (on && !counterOn) {
      counter.show(true);
      const g = gsapOrNull();
      // The counter drops in as the first screen leaves (FR-035).
      if (g) g.fromTo(counter.el, { y: -24, scale: 0.85, autoAlpha: 0 },
        { y: 0, scale: 1, autoAlpha: 1, duration: 0.5, ease: "back.out(1.8)", clearProps: "all" });
    } else if (!on) {
      counter.show(false);
    }
    counterOn = on;
    if (step === 0) counter.set(0);
    else if (step <= 2) counter.set(beat1.minutes * p);
  }

  // Wayfinding (FR-040, FR-042): the drive's status line and the progress marker.
  function wayfind(step, p) {
    progress?.set(STOP[step], step === 1 || step === 2 ? p : 0);
    if (cue) {
      const arrived = step > 1 || (step === 1 && p >= 1);
      cue.el.textContent = arrived ? cue.arrived : cue.going;
      cue.el.classList.toggle("is-arrived", arrived);
    }
  }

  function show(step, progressP = 1) {
    const p = reducedMotion() ? 1 : progressP;
    // The counter is shown first, so the map can measure it and keep labels clear (T103).
    counterFor(step, step === 0 ? 0 : p);
    wayfind(step, step === 0 ? 0 : p);
    map.render(step, step <= 2 ? p : 1, step === 4 ? pick : null);
    alt(step);
  }

  // The step whose text matches the map is marked; the others fade (FR-041).
  function markActive(index) {
    steps.forEach((s, i) => s.classList.toggle("is-active", i === index));
    scrolly.classList.toggle("has-active", index !== null);
  }

  let active = 0;
  const prog = { 1: 0, 2: 0 }; // how much of the drive and of the race is on screen
  const played = { 1: false, 2: false }; // played to the end on its own; scroll must not rewind it
  let autoplay = null; // { step, id } while a step plays on its own
  let zooming = false; // the zoom into beat two is running; the race waits for it
  let running = null; // the zoom, band fill, or pick animation now playing
  let glide = null;

  function stopRunning() {
    if (running) running.kill();
    running = null;
    zooming = false;
    map.settle();
  }

  // Draw a scroll-played step at `p`.
  function scrub(step, p) {
    prog[step] = p;
    if (step === 2 && zooming) return;
    show(step, p);
  }

  // Scroll progress reaches the map through a short ease, so the marker glides (FR-032).
  const target = { p: 0 };
  function glideTo(step, p) {
    const g = gsapOrNull();
    if (!g) { scrub(step, p); return; }
    glide?.kill();
    target.p = prog[step];
    glide = g.to(target, {
      p, duration: 0.45, ease: "power3.out",
      onUpdate: () => { if (active === step && autoplay === null) scrub(step, target.p); },
    });
  }

  function stopAutoplay() {
    if (autoplay !== null) cancelAnimationFrame(autoplay.id);
    autoplay = null;
  }

  function startAutoplay(step) {
    stopAutoplay();
    glide?.kill();
    const from = prog[step];
    const t0 = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / AUTOPLAY_MS[step]);
      scrub(step, from + (1 - from) * t);
      if (t < 1) autoplay.id = requestAnimationFrame(tick);
      else { autoplay = null; played[step] = true; }
    };
    autoplay = { step, id: requestAnimationFrame(tick) };
  }

  // Beat two from above: a short zoom out from the route, then the race follows the scroll
  // (FR-033, FR-034).
  function enterBeatTwo(prev) {
    prog[2] = 0;
    show(2, 0);
    const g = gsapOrNull();
    if (!g) { scrub(2, 1); return; }
    const zoom = map.zoomFrom(prev, ZOOM_S);
    if (!zoom) return;
    zooming = true;
    running = g.timeline().add(zoom).call(() => {
      zooming = false;
      if (active === 2) show(2, prog[2]);
    });
  }

  // Beat three from above: the bands fill in, lightest first (FR-034).
  function playBeatThree() {
    const from = counter.el.hidden ? null : counter.el.getBoundingClientRect();
    show(3);
    running = map.fillBands();
    onBeatThree(from, running);
  }

  const scroller = scrollama();
  scroller
    .setup({ step: ".scrolly__steps .step", offset: OFFSET, progress: true })
    .onStepEnter(({ index, direction }) => {
      const prev = map.framing();
      active = index;
      markActive(index);
      if (autoplay !== null) {
        // Focus jumps the page to the step, passing earlier steps: those must not stop it.
        if (index <= autoplay.step) return;
        stopAutoplay();
      }
      // The finder step arriving just after a pick must not cut short the pick's zoom.
      if (index === 4 && pick && running?.data === "pick" && running.isActive()) return;
      stopRunning();
      glide?.kill();
      for (const s of [1, 2]) if (s !== index) played[s] = false;
      if (played[index]) return;
      const down = direction === "down";
      // Entering a scroll-played step from above starts it at zero; from below, it ends full.
      if (index === 1) scrub(1, down && !reducedMotion() ? 0 : 1);
      else if (index === 2 && down && !reducedMotion()) enterBeatTwo(prev);
      else if (index === 2) scrub(2, 1);
      else if (index === 3 && down) playBeatThree();
      else show(index, 1);
    })
    .onStepExit(({ index, direction }) => {
      if (index === 0 && direction === "up") markActive(null);
    })
    .onStepProgress(({ index, progress: stepP }) => {
      // A late progress event must not redraw a step over a later one.
      if (!(index in SCRUB_END) || active !== index || autoplay !== null || played[index]) return;
      const p = reducedMotion() ? 1 : Math.min(1, stepP / SCRUB_END[index]);
      glideTo(index, p);
    });

  // Keyboard focus on the drive or the race plays it to the end (FR-018). Mouse clicks do not.
  for (const step of [1, 2]) {
    const el = document.querySelector(`.scrolly__steps .step[data-step="${step}"]`);
    if (!el) continue;
    el.addEventListener("focus", () => {
      if (!reducedMotion() && el.matches(":focus-visible") && prog[step] < 1) {
        if (step === 2) stopRunning();
        startAutoplay(step);
      }
    });
    el.addEventListener("blur", () => { if (autoplay?.step === step) stopAutoplay(); });
  }

  // A pick shows on the map at once, even if the finder step is not yet the active one. The map
  // zooms from where it was to the place and its clinic, and the straight line draws (FR-037).
  function setPick(place, clinic, road = null) {
    const prev = map.framing();
    pick = { place, clinic, road };
    active = 4;
    markActive(4);
    stopAutoplay();
    stopRunning();
    map.render(4, 1, pick);
    alt(4);
    counterFor(4, 1);
    wayfind(4, 1);
    const g = gsapOrNull();
    if (!g) return;
    running = g.timeline({ data: "pick" });
    const zoom = map.zoomFrom(prev);
    if (zoom) running.add(zoom);
    const line = document.querySelector("#map .pick-line");
    const note = document.querySelector("#map .pick-note");
    if (line) {
      const x2 = line.getAttribute("x2");
      const y2 = line.getAttribute("y2");
      running.fromTo(line, { attr: { x2: line.getAttribute("x1"), y2: line.getAttribute("y1") } },
        { attr: { x2, y2 }, duration: 0.8, ease: "power2.inOut" });
    }
    if (note) running.fromTo(note, { opacity: 0 }, { opacity: 1, duration: 0.3 });
    // The road draws in at the pace of the drive, as the trip did in beat one (FR-045).
    if (road) {
      const draw = { f: 0 };
      map.drawPickRoad(0);
      running.to(draw, { f: 1, duration: 1.4, ease: "none", onUpdate: () => map.drawPickRoad(draw.f) });
    }
  }

  show(0, 0);
  markActive(null);
  window.addEventListener("resize", () => {
    stopRunning();
    scroller.resize();
    map.resize();
  });
  return { scroller, setPick };
}
