// Motion with GSAP (T088, FR-032 to FR-038). GSAP loads after the first screen, as its own
// chunk, so it never slows the headline (SC-004). Every helper here ends in the same state the
// page shows without it, and with reduced motion requested it jumps straight to that state.
export function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

let loading = null;
let lib = null;

export function loadMotion() {
  // GSAP core only: Scrollama already tracks the steps, so ScrollTrigger would be a second
  // scroll system, and the finder's straight line grows with a plain attribute tween.
  loading ??= import("gsap").then((g) => {
    lib = g.gsap;
    return lib;
  });
  return loading;
}

// GSAP once loaded and motion is wanted, else null: callers then set the end state directly.
export function gsapOrNull() {
  return lib && !reducedMotion() ? lib : null;
}

// Count a number up to its value. The visible digits are aria-hidden by the caller; screen
// readers get the final value from separate text (FR-038).
export function countUp(el, to, { format = (v) => String(Math.round(v)), duration = 1.2, from = 0 } = {}) {
  const g = gsapOrNull();
  if (!g) {
    el.textContent = format(to);
    return null;
  }
  const o = { v: from };
  el.textContent = format(from);
  return g.to(o, {
    v: to, duration, ease: "power2.out",
    onUpdate: () => { el.textContent = format(o.v); },
    onComplete: () => { el.textContent = format(to); },
  });
}

// Run `fn` once each time `el` scrolls into view from below.
export function onEnterView(el, fn, threshold = 0.4) {
  let wasBelow = true;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting && wasBelow) fn();
      if (!e.isIntersecting) wasBelow = e.boundingClientRect.top > 0;
    }
  }, { threshold });
  io.observe(el);
  return () => io.disconnect();
}
