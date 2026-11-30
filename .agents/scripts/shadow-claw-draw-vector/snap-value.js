/**
 * .agents/scripts/shadow-claw-draw-vector/snap-value.js
 */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";

/**
 * Snaps a coordinate or length to the nearest grid multiple when snapping is enabled.
 * @param {unknown} value
 * @param {number} [gridSize=16]
 * @param {boolean} [enabled=true]
 * @returns {number}
 */
export function snapValue(value, gridSize = 16, enabled = true) {
  const n = Number(value) || 0;
  if (!enabled || !gridSize || gridSize <= 0) return roundNum(n);
  return roundNum(Math.round(n / gridSize) * gridSize);
}
