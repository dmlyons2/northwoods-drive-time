// Scroll beats (T026 to T028, T031). Steps: 0 sets up the trip, 1 drives it with scroll
// progress, 2 compares Madison, 3 shows the state. Reduced motion shows each end state.
import scrollama from "scrollama";

const DRIVE_END = 0.85;
// A keyboard user who tabs to the drive does not scroll through it, so it plays on its own.
const AUTOPLAY_MS = 4000;

export function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function setupBeats({ map, clock, legendEl, story }) {
  const [beat1, beat2] = story.beats;
  const still = reducedMotion();
  const altEl = document.getElementById("map-alt");
  let pick = null; // the finder's chosen place and clinic (T059)

  function show(step, progress) {
    const p = still ? 1 : progress;
    legendEl.hidden = step < 3; // first, so the map can measure the legend it makes room for
    map.render(step, step === 1 ? p : 1, step === 4 ? pick : null);
    // The map's text alternative follows the beat on screen (FR-016).
    altEl.textContent = step === 4 && pick
      ? `${story.alt_text.beat3} Marked: ${pick.place.name}, ${pick.place.county} County, and ` +
        `${pick.clinic.name} in ${pick.clinic.city}.`
      : story.alt_text[step === 0 ? "beat1" : `beat${Math.min(step, 3)}`];
    if (step === 0) {
      clock.set(0);
      clock.label(`Leaving ${beat1.origin_label}`);
    } else if (step === 1) {
      clock.set(beat1.minutes * p);
      clock.label(`To ${beat1.clinic_name}, ${beat1.clinic_city}`);
    } else if (step === 2) {
      clock.set(beat2.minutes);
      clock.label(`From ${beat2.origin_label}`);
    } else if (step === 4 && pick) {
      clock.set(pick.place.minutes);
      clock.label(`From ${pick.place.name}, ${pick.place.county} County, to ${pick.clinic.city}`);
    } else {
      clock.set(beat1.minutes);
      clock.label(`From ${beat1.origin_label}`);
    }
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
      // Entering the drive from above starts the clock at zero; from below, it ends full.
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
