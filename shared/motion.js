// Short entrances shared by the hub and every game. Nothing waits for them: a screen
// can be used while it is still moving, and they are off when the device asks for less motion.
const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
const OVERSHOOT = "cubic-bezier(0.34, 1.56, 0.64, 1)";
// A spring that goes past the end, comes back and settles. Older browsers overshoot once.
const SPRING =
  "linear(0, 0.284, 0.57, 0.812, 0.987, 1.093, 1.141, 1.147, 1.126, 1.093, 1.058, 1.028, 1.005, 0.991, 0.984, 0.982, 0.984, 0.988, 0.992, 0.996, 0.999, 1.001, 1.002, 1.002, 1)";
const ELASTIC = CSS.supports("animation-timing-function", SPRING) ? SPRING : OVERSHOOT;

// The last items of a long list start together, so no list takes long to arrive
const MAX_STAGGERED = 14;

function animate(target, from, { duration = 320, easing = EASE_OUT, stagger = 0, delay = 0 } = {}) {
  if (lessMotion.matches || !target) return;
  const elements = target instanceof Element ? [target] : [...target];
  elements.forEach((el, index) => {
    const wait = delay + stagger * Math.min(index, MAX_STAGGERED);
    const { opacity, ...movement } = from;
    el.animate(movement, { duration, easing, delay: wait, fill: "backwards" });
    // Fading apart from the movement keeps an overshoot from affecting it
    if (opacity !== undefined) {
      el.animate({ opacity: [opacity, 1] }, { duration: Math.min(duration, 180), delay: wait, fill: "backwards" });
    }
  });
}

// Come up into place
function riseIn(target, options) {
  animate(target, { translate: ["0 22px", "0 0"], opacity: 0 }, { duration: 420, easing: OVERSHOOT, ...options });
}

// Drop into place. Starting above never makes a scrolling list longer.
function dropIn(target, options) {
  animate(target, { translate: ["0 -10px", "0 0"], opacity: 0 }, { stagger: 28, ...options });
}

// Grow into place
function popIn(target, options) {
  animate(target, { scale: [0.86, 1], opacity: 0 }, { duration: 380, easing: OVERSHOOT, ...options });
}

// Something already on screen changed
function pulse(target, options) {
  animate(target, { scale: [0.93, 1] }, { duration: 520, easing: ELASTIC, ...options });
}

function bump(target, options) {
  animate(target, { scale: [1.35, 1] }, { duration: 560, easing: ELASTIC, ...options });
}

// A drawn face springs up from the edge it stands on
function springUp(target, options) {
  if (!target) return;
  target.style.transformOrigin = "50% 100%";
  animate(target, { scale: ["1.06 0.6", "1 1"] }, { duration: 760, easing: ELASTIC, ...options });
}

// A panel slides in from the edge it is attached to: the bottom, or the side on wide screens
function slideIn(panel) {
  if (!panel) return;
  const beside = getComputedStyle(panel.parentElement).flexDirection === "row";
  const side = document.documentElement.dir === "rtl" ? -1 : 1;
  animate(panel, { translate: [beside ? `${side * 36}px 0` : "0 36px", "0 0"] }, { duration: 420 });
}

// Items that a change moved glide from where they were
function glideFrom(before, elements) {
  elements.forEach((el, index) => {
    if (!before[index]) return;
    const now = el.getBoundingClientRect();
    const x = before[index].left - now.left;
    const y = before[index].top - now.top;
    if (x || y) animate(el, { translate: [`${x}px ${y}px`, "0 0"] }, { duration: 360, easing: OVERSHOOT });
  });
}

function screenColor(screen) {
  return [screen, screen.firstElementChild]
    .map((el) => getComputedStyle(el).backgroundColor)
    .find((color) => color !== "rgba(0, 0, 0, 0)" && color !== "transparent");
}

// Blend the previous screen's color into the next screen while that one fades in
const pageColor = getComputedStyle(document.body).backgroundColor;
function blendScreens(previous, next) {
  if (previous === next) return;
  const colors = [previous, next].map((screen) => screenColor(screen) ?? pageColor);
  animate(document.body, { backgroundColor: colors }, { duration: 220 });
  animate(next, { opacity: [0, 1] }, { duration: 220 });
}
