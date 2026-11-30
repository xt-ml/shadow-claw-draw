/**
 * .agents/scripts/shadow-claw-draw-bitmap/rgba-to-hex.js
 */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";

/**
 * Converts RGB integer channels into an opaque `#rrggbb` hex string.
 * @param {number} r
 * @param {number} g
 * @param {number} b
 * @returns {string}
 */
export function rgbaToHex(r, g, b) {
  /** @param {number} n */
  const toHex = (n) =>
    clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
