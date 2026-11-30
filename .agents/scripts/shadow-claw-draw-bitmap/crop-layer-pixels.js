/**
 * .agents/scripts/shadow-claw-draw-bitmap/crop-layer-pixels.js
 */

/** @import { Rect2D } from "../types.js" */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";

/**
 * Crops an RGBA pixel buffer to `rect` clamped inside `(width, height)`.
 * @param {Uint8ClampedArray} pixels
 * @param {number} width
 * @param {number} height
 * @param {Rect2D} rect
 * @returns {{ width: number, height: number, pixels: Uint8ClampedArray }}
 */
export function cropLayerPixels(pixels, width, height, rect) {
  const x0 = clamp(Math.round(rect.x), 0, Math.max(0, width - 1));
  const y0 = clamp(Math.round(rect.y), 0, Math.max(0, height - 1));
  const cw = clamp(Math.round(rect.width), 1, width - x0);
  const ch = clamp(Math.round(rect.height), 1, height - y0);
  const out = new Uint8ClampedArray(cw * ch * 4);

  for (let y = 0; y < ch; y++) {
    const srcStart = ((y0 + y) * width + x0) * 4;
    const dstStart = y * cw * 4;
    out.set(pixels.subarray(srcStart, srcStart + cw * 4), dstStart);
  }
  return { width: cw, height: ch, pixels: out };
}
