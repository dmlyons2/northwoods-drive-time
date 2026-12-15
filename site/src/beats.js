// Scroll beats (T026 to T028, T031, T090 to T093). Steps: 0 sets up the trip, 1 drives it with
// scroll progress, 2 zooms out and races Madison, 3 fills in the state, 4 is the finder.
// Reduced motion shows each end state at once (FR-015, FR-038).
import scrollama from "scrollama";
import { gsapOrNull, reducedMotion } from "./motion.js";

export { reducedMotion };

const DRIVE_END = 0.85;
// A keyboard user who tabs to the drive does not scroll through it, so it plays on its own.
const AUTOPLAY_MS = 4000;
// The race in beat two lasts this long for the Crandon trip; Madison takes its true share.
const RACE_S = 5;

export function setupBeats({ map, counter, story, onBeatThree = () => {} }) {
  const [beat1] = story.beats;
  const altEl = document.getElementById("map-alt");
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

  function show(step, progress = 1) {
    const p = reducedMotion() ? 1 : progress;
    map.render(step, step <= 2 ? p : 1, step === 4 ? pick : null);
    alt(step);
    counterFor(step, step === 0 ? 0 : p);
  }

  let active = 0;
  let driveP = 0; // how much of the drive is on screen
  let autoplay = null; // requestAnimationFrame id while the drive plays on its own
  let played = false; // the drive played to the end on its own; scrolling must not rewind it
  let running = null; // the zoom, race, or band fill now playing

  function stopRunning() {
    if (running) running.kill();
    running = null;
    map.settle();
  }

  function drive(p) {
    driveP = p;
    show(1, p);
  }

  // Scroll progress reaches the drive through a short ease, so the marker glides (FR-032).
  const target = { p: 0 };
  let glide = null;
  function driveTo(p) {
    const g = gsapOrNull();
    if (!g) { drive(p); return; }
    glide?.kill();
    target.p = driveP;
    glide = g.to(target, {
      p, duration: 0.45, ease: "power3.out",
      onUpdate: () => { if (active === 1 && autoplay === null) drive(target.p); },
    });
  }

  function stopAutoplay() {
    if (autoplay !== null) cancelAnimationFrame(autoplay);
    autoplay = null;
  }

  function startAutoplay() {
    stopAutoplay();
    glide?.kill();
    const from = driveP;
    const t0 = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / AUTOPLAY_MS);
      drive(from + (1 - from) * t);
      autoplay = t < 1 ? requestAnimationFrame(tick) : null;
      if (t >= 1) played = true;
    };
    autoplay = requestAnimationFrame(tick);
  }

  // Beat two from above: zoom out from the route, then race the two trips (FR-033, FR-034).
  function playBeatTwo(prev) {
    const g = gsapOrNull();
    show(2, g ? 0 : 1);
    if (!g) return;
    const race = { t: 0 };
    running = g.timeline();
    const zoom = map.zoomFrom(prev);
    if (zoom) running.add(zoom);
    running.to(race, {
      t: 1, duration: RACE_S, ease: "none",
      onUpdate: () => { if (active === 2) { map.render(2, race.t); counter.set(beat1.minutes * race.t); } },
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
    .setup({ step: ".scrolly__steps .step", offset: 0.6, progress: true })
    .onStepEnter(({ index, direction }) => {
      const prev = map.framing();
      active = index;
      if (autoplay !== null) {
        // Focus jumps the page to the drive, passing earlier steps: those must not stop it.
        if (index <= 1) return;
        stopAutoplay();
      }
      // The finder step arriving just after a pick must not cut short the pick's zoom.
      if (index === 4 && pick && running?.data === "pick" && running.isActive()) return;
      stopRunning();
      glide?.kill();
      if (index !== 1) played = false;
      if (index === 1 && played) return;
      const down = direction === "down";
      // Entering the drive from above starts the counter at zero; from below, it ends full.
      if (index === 1) drive(down || reducedMotion() ? (down ? 0 : 1) : 1);
      else if (index === 2 && down) playBeatTwo(prev);
      else if (index === 3 && down) playBeatThree();
      else show(index, 1);
    })
    .onStepProgress(({ index, progress }) => {
      // A late progress event from the drive must not redraw it over a later beat.
      if (index !== 1 || active !== 1 || autoplay !== null || played) return;
      // The drive finishes at 85% of the step, so the full trip shows before the next beat.
      const p = reducedMotion() ? 1 : Math.min(1, progress / DRIVE_END);
      driveTo(p);
    });

  // Keyboard focus on the drive step plays the trip to the end (FR-018). Mouse clicks do not.
  const driveStep = document.querySelector('.scrolly__steps .step[data-step="1"]');
  if (driveStep) {
    driveStep.addEventListener("focus", () => {
      if (!reducedMotion() && driveStep.matches(":focus-visible") && driveP < 1) startAutoplay();
    });
    driveStep.addEventListener("blur", stopAutoplay);
  }

  // A pick shows on the map at once, even if the finder step is not yet the active one. The map
  // zooms from where it was to the place and its clinic, and the straight line draws (FR-037).
  function setPick(place, clinic) {
    const prev = map.framing();
    pick = { place, clinic };
    active = 4;
    stopAutoplay();
    stopRunning();
    map.render(4, 1, pick);
    alt(4);
    counterFor(4, 1);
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
  }

  show(0, 0);
  window.addEventListener("resize", () => {
    stopRunning();
    scroller.resize();
    map.resize();
  });
  return { scroller, setPick };
}
