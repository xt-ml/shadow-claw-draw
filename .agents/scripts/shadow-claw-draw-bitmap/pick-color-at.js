/**
 * .agents/scripts/shadow-claw-draw-bitmap/pick-color-at.js
 */

/** @import { RgbaColor } from "../types.js" */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { rgbaToHex } from "./rgba-to-hex.js";

/**
 * Samples the RGBA channels and `#rrggbb` hex color at clamped `(x, y)`.
 * @param {Uint8ClampedArray | Uint8Array} pixels
 * @param {number} width
 * @param {number} height
 * @param {number} x
 * @param {number} y
 * @returns {RgbaColor & { hex: string }}
 */
export function pickColorAt(pixels, width, height, x, y) {
  const px = clamp(Math.round(x), 0, width - 1);
  const py = clamp(Math.round(y), 0, height - 1);
  const idx = (py * width + px) * 4;
  const r = pixels[idx] || 0;
  const g = pixels[idx + 1] || 0;
  const b = pixels[idx + 2] || 0;
  const a = pixels[idx + 3] || 0;
  return { r, g, b, a, hex: rgbaToHex(r, g, b) };
}
