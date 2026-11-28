// Functional motion helpers only. Decorative effects (ripple, tilt, spotlight,
// scroll reveal, confetti) were removed with the kit-sheet redesign.
// The only animated properties are transform, opacity and stroke-dashoffset;
// CSS zeroes every duration under prefers-reduced-motion.

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Run `fn` after two animation frames, so a freshly inserted element gets its
 *  start state painted before a transition class is added. */
export function afterPaint(fn: () => void): () => void {
  let a = 0;
  let b = 0;
  a = requestAnimationFrame(() => {
    b = requestAnimationFrame(fn);
  });
  return () => {
    cancelAnimationFrame(a);
    cancelAnimationFrame(b);
  };
}
