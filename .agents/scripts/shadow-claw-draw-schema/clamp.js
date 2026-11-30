/**
 * .agents/scripts/shadow-claw-draw-schema/clamp.js
 */

/**
 * Clamps a numeric input into the inclusive `[min, max]` range.
 * @param {unknown} val
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(val, min, max) {
  const n = Number(val);
  if (Number.isNaN(n)) return min;
  return Math.max(min, Math.min(max, n));
}
