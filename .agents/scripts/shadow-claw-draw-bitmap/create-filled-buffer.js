/**
 * .agents/scripts/shadow-claw-draw-bitmap/create-filled-buffer.js
 */

import { parseHexColor } from "./parse-hex-color.js";

/**
 * Allocates an RGBA `Uint8ClampedArray` pixel buffer filled with `fill`.
 * @param {number} width
 * @param {number} height
 * @param {string} [fill="transparent"]
 * @returns {Uint8ClampedArray}
 */
export function createFilledBuffer(width, height, fill = "transparent") {
  const buf = new Uint8ClampedArray(width * height * 4);
  if (fill && fill !== "transparent") {
    const { r, g, b, a } = parseHexColor(fill);
    for (let i = 0; i < buf.length; i += 4) {
      buf[i] = r;
      buf[i + 1] = g;
      buf[i + 2] = b;
      buf[i + 3] = a;
    }
  }
  return buf;
}
