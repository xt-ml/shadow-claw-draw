/**
 * .agents/scripts/shadow-claw-draw-schema/round-num.js
 */

/**
 * Rounds a number to `decimals` decimal places (returning `0` for non-finite values).
 * @param {unknown} val
 * @param {number} [decimals=3]
 * @returns {number}
 */
export function roundNum(val, decimals = 3) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  const factor = 10 ** decimals;
  return Math.round(n * factor) / factor;
}
