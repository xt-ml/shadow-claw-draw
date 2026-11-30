/**
 * .agents/scripts/shadow-claw-draw-quantize/srgb-to-linear.js
 */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";

const SRGB_TO_LINEAR_LUT = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  SRGB_TO_LINEAR_LUT[i] =
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/**
 * Converts an 8-bit sRGB channel (0..255) into linear light `[0, 1]`.
 * @param {number} u8
 * @returns {number}
 */
export function srgbToLinear(u8) {
  const idx = clamp(Math.round(u8), 0, 255);
  return SRGB_TO_LINEAR_LUT[idx];
}
