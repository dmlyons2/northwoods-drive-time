// Scroll beats (T026 to T028, T031). Steps: 0 sets up the trip, 1 drives it with scroll
// progress, 2 compares Madison, 3 shows the state. Reduced motion shows each end state.
import scrollama from "scrollama";

const DRIVE_END = 0.85;

export function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function setupBeats({ map, clock, legendEl, story }) {
  const [beat1, beat2] = story.beats;
  const still = reducedMotion();
  const altEl = document.getElementById("map-alt");

  function show(step, progress) {
    const p = still ? 1 : progress;
    legendEl.hidden = step !== 3; // first, so the map can measure the legend it makes room for
    map.render(step, step === 1 ? p : 1);
    // The map's text alternative follows the beat on screen (FR-016).
    altEl.textContent = story.alt_text[step === 0 ? "beat1" : `beat${step}`];
    if (step === 0) {
      clock.set(0);
      clock.label(`Leaving ${beat1.origin_label}`);
    } else if (step === 1) {
      clock.set(beat1.minutes * p);
      clock.label(`To ${beat1.clinic_name}, ${beat1.clinic_city}`);
    } else if (step === 2) {
      clock.set(beat2.minutes);
      clock.label(`From ${beat2.origin_label}`);
    } else {
      clock.set(beat1.minutes);
      clock.label(`From ${beat1.origin_label}`);
    }
  }

  let active = 0;
  const scroller = scrollama();
  scroller
    .setup({ step: ".scrolly__steps .step", offset: 0.6, progress: !still })
    .onStepEnter(({ index, direction }) => {
      active = index;
      // Entering the drive from above starts the clock at zero; from below, it ends full.
      show(index, index === 1 && direction === "down" ? 0 : 1);
    })
    .onStepProgress(({ index, progress }) => {
      // A late progress event from the drive must not redraw it over a later beat.
      if (index !== 1 || active !== 1) return;
      // The drive finishes at 85% of the step, so the full trip shows before the next beat.
      show(1, Math.min(1, progress / DRIVE_END));
    });

  show(0, 0);
  window.addEventListener("resize", () => {
    scroller.resize();
    map.resize();
  });
  return scroller;
}
