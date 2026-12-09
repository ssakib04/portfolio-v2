/**
 * Motion tokens for JS-driven animation (GSAP, Motion, Three.js).
 * Keep in sync with the `--ease-*` and `--duration-*` tokens in
 * `src/styles/tokens.css`.
 */

export const ease = {
  outExpo: [0.16, 1, 0.3, 1],
  outQuart: [0.25, 1, 0.5, 1],
  inOutQuart: [0.76, 0, 0.24, 1],
  cinematic: [0.65, 0, 0.35, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>;

/** Durations in seconds (the unit GSAP and Motion expect). */
export const duration = {
  instant: 0.12,
  fast: 0.24,
  base: 0.48,
  slow: 0.9,
  cinematic: 1.6,
} as const;

export type EaseName = keyof typeof ease;
export type DurationName = keyof typeof duration;
