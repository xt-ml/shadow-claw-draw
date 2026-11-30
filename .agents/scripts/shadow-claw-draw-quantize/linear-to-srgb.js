/**
 * .agents/scripts/shadow-claw-draw-quantize/linear-to-srgb.js
 */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";

/**
 * Converts a linear light component `[0, 1]` back into an 8-bit sRGB integer `0..255`.
 * @param {number} lin
 * @returns {number}
 */
export function linearToSrgb(lin) {
  const v = clamp(lin, 0, 1);
  const s = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  return clamp(Math.round(s * 255), 0, 255);
}
