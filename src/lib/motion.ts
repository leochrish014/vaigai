/**
 * The two things the hero animates with on the canvas: the house easing and a
 * clamp. The DOM side gets the same curve as a string from `HERO_EASE`.
 */

/** `cubic-bezier(.16, 1, .3, 1)`, the curve the intro sweep and every reveal use. */
export const HERO_EASE = 'cubic-bezier(.16, 1, .3, 1)';

export const SWEEP_MS = 1700;
export const REVEAL_MS = 420;
export const LETTER_OUT_MS = 180;
/* Calm enough that the swap (title out, new splash, new price) reads, and the
   same milk burst is not flashing every three seconds. */
export const AUTOPLAY_MS = 4600;

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

/** A cubic-bezier easing curve, sampled by bisection on x. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const ax = 3 * x1 - 3 * x2 + 1;
  const bx = 3 * x2 - 6 * x1;
  const cx = 3 * x1;

  const ay = 3 * y1 - 3 * y2 + 1;
  const by = 3 * y2 - 6 * y1;
  const cy = 3 * y1;

  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;

  return (input: number) => {
    const x = clamp(input);
    if (x === 0 || x === 1) return x;
    let low = 0;
    let high = 1;
    let t = x;
    for (let i = 0; i < 18; i += 1) {
      const value = sampleX(t);
      if (Math.abs(value - x) < 1e-4) break;
      if (value < x) low = t;
      else high = t;
      t = (low + high) / 2;
    }
    return sampleY(t);
  };
}

/** `easeOutQuint`-ish sweep used by the arc: the same curve as the CSS above. */
export const sweepEase = cubicBezier(0.16, 1, 0.3, 1);

/** Frame-rate independent approach: `lerp(a, b, 0.12)` at 60fps. */
export function lerp(from: number, to: number, amount: number): number {
  return from + (to - from) * clamp(amount);
}

/** Exponential smoothing that behaves the same at 30 and 144 fps. */
export function approach(from: number, to: number, dt: number, rate = 9): number {
  if (Math.abs(to - from) < 0.001) return to;
  return lerp(from, to, 1 - Math.exp(-rate * dt));
}

/** 0 → 1 with a flat start and finish, between two edges. */
export function smoothstep(edge0: number, edge1: number, value: number): number {
  if (edge0 === edge1) return value < edge0 ? 0 : 1;
  const t = clamp((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
