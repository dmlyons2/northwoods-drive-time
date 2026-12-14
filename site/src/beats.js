// Scroll beats (T026 to T028, T031). Steps: 0 sets up the trip, 1 drives it with scroll
// progress, 2 compares Madison, 3 shows the state. Reduced motion shows each end state.
import scrollama from "scrollama";

const DRIVE_END = 0.85;
// A keyboard user who tabs to the drive does not scroll through it, so it plays on its own.
const AUTOPLAY_MS = 4000;

export function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function setupBeats({ map, counter, story }) {
  const [beat1] = story.beats;
  const still = reducedMotion();
  const altEl = document.getElementById("map-alt");
  let pick = null; // the finder's chosen place and clinic (T059)

  function show(step, progress) {
    const p = still ? 1 : progress;
    map.render(step, step === 1 ? p : 1, step === 4 ? pick : null);
    // The map's text alternative follows the beat on screen (FR-016).
    altEl.textContent = step === 4 && pick
      ? `${story.alt_text.beat3} Marked: ${pick.place.name}, ${pick.place.county} County, and ` +
        `${pick.clinic.name} in ${pick.clinic.city}.`
      : story.alt_text[step === 0 ? "beat1" : `beat${Math.min(step, 3)}`];
    // The "On the road" counter belongs to the drive (FR-003): it starts at 0:00, counts with
    // the route, and holds the full trip through the Madison comparison. The statewide map and
    // the finder carry their times on signs instead.
    counter.show(step <= 2);
    if (step === 0) counter.set(0);
    else if (step === 1) counter.set(beat1.minutes * p);
    else counter.set(beat1.minutes);
  }

  let active = 0;
  let driveP = 0; // how much of the drive is on screen
  let autoplay = null; // requestAnimationFrame id while the drive plays on its own
  let played = false; // the drive played to the end on its own; scrolling must not rewind it

  function drive(p) {
    driveP = p;
    show(1, p);
  }

  function stopAutoplay() {
    if (autoplay !== null) cancelAnimationFrame(autoplay);
    autoplay = null;
  }

  function startAutoplay() {
    stopAutoplay();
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

  const scroller = scrollama();
  scroller
    .setup({ step: ".scrolly__steps .step", offset: 0.6, progress: !still })
    .onStepEnter(({ index, direction }) => {
      active = index;
      if (autoplay !== null) {
        // Focus jumps the page to the drive, passing earlier steps: those must not stop it.
        if (index <= 1) return;
        stopAutoplay();
      }
      if (index !== 1) played = false;
      if (index === 1 && played) return;
      // Entering the drive from above starts the counter at zero; from below, it ends full.
      if (index === 1) drive(direction === "down" ? 0 : 1);
      else show(index, 1);
    })
    .onStepProgress(({ index, progress }) => {
      // A late progress event from the drive must not redraw it over a later beat.
      if (index !== 1 || active !== 1 || autoplay !== null || played) return;
      // The drive finishes at 85% of the step, so the full trip shows before the next beat.
      drive(Math.min(1, progress / DRIVE_END));
    });

  // Keyboard focus on the drive step plays the trip to the end (FR-018). Mouse clicks do not.
  const driveStep = document.querySelector('.scrolly__steps .step[data-step="1"]');
  if (!still && driveStep) {
    driveStep.addEventListener("focus", () => {
      if (driveStep.matches(":focus-visible") && driveP < 1) startAutoplay();
    });
    driveStep.addEventListener("blur", stopAutoplay);
  }

  // A pick shows on the map at once, even if the finder step is not yet the active one.
  function setPick(place, clinic) {
    pick = { place, clinic };
    active = 4;
    stopAutoplay();
    show(4, 1);
  }

  show(0, 0);
  window.addEventListener("resize", () => {
    scroller.resize();
    map.resize();
  });
  return { scroller, setPick };
}
