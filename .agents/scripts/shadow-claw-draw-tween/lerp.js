/**
 * .agents/scripts/shadow-claw-draw-tween/lerp.js
 */

/**
 * Linearly interpolates between `a` and `b` at factor `t`.
 * @param {number} a
 * @param {number} b
 * @param {number} t
 * @returns {number}
 */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}
