/**
 * .agents/scripts/shadow-claw-draw-bitmap/flood-fill-pixels.js
 */

/** @import { FloodFillOptions } from "../types.js" */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { parseHexColor } from "./parse-hex-color.js";
import { isDocPointSelected } from "./is-doc-point-selected.js";

/**
 * Performs contiguous scanline or global tolerance-based flood fill on an RGBA buffer.
 * @param {Uint8ClampedArray} pixels
 * @param {number} width
 * @param {number} height
 * @param {number} startX
 * @param {number} startY
 * @param {string} fillColor
 * @param {number} [tolerance=24]
 * @param {boolean} [contiguous=true]
 * @param {FloodFillOptions | null} [options=null]
 * @returns {number} Number of pixels modified.
 */
export function floodFillPixels(
  pixels,
  width,
  height,
  startX,
  startY,
  fillColor,
  tolerance = 24,
  contiguous = true,
  options = null,
) {
  const sx = Math.round(startX);
  const sy = Math.round(startY);
  const sel = options?.selection || null;
  const ox = options?.offsetX || 0;
  const oy = options?.offsetY || 0;
  const docW = options?.docWidth ?? null;
  const docH = options?.docHeight ?? null;

  /**
   * @param {number} lx
   * @param {number} ly
   * @returns {boolean}
   */
  const isAllowedPixel = (lx, ly) => {
    if (lx < 0 || lx >= width || ly < 0 || ly >= height) return false;
    const dx = lx + ox;
    const dy = ly + oy;
    if (docW !== null && (dx < 0 || dx >= docW)) return false;
    if (docH !== null && (dy < 0 || dy >= docH)) return false;
    if (sel && !isDocPointSelected(dx, dy, sel)) return false;
    return true;
  };

  if (!isAllowedPixel(sx, sy)) return 0;

  const targetIdx = (sy * width + sx) * 4;
  const tr = pixels[targetIdx];
  const tg = pixels[targetIdx + 1];
  const tb = pixels[targetIdx + 2];
  const ta = pixels[targetIdx + 3];

  const fill = parseHexColor(fillColor);
  if (tr === fill.r && tg === fill.g && tb === fill.b && ta === fill.a) {
    return 0;
  }

  const tol = clamp(tolerance, 0, 255);
  /**
   * @param {number} idx
   * @returns {boolean}
   */
  const matches = (idx) =>
    Math.abs(pixels[idx] - tr) <= tol &&
    Math.abs(pixels[idx + 1] - tg) <= tol &&
    Math.abs(pixels[idx + 2] - tb) <= tol &&
    Math.abs(pixels[idx + 3] - ta) <= tol;

  let changed = 0;
  if (!contiguous) {
    for (let ly = 0; ly < height; ly++) {
      for (let lx = 0; lx < width; lx++) {
        if (!isAllowedPixel(lx, ly)) continue;
        const i = (ly * width + lx) * 4;
        if (matches(i)) {
          pixels[i] = fill.r;
          pixels[i + 1] = fill.g;
          pixels[i + 2] = fill.b;
          pixels[i + 3] = fill.a;
          changed++;
        }
      }
    }
    return changed;
  }

  const visited = new Uint8Array(width * height);
  /** @type {Array<[number, number]>} */
  const stack = [[sx, sy]];
  while (stack.length > 0) {
    const popped = stack.pop();
    if (!popped) continue;
    const [x, y] = popped;
    if (!isAllowedPixel(x, y)) continue;
    let lx = x;
    while (
      lx > 0 &&
      isAllowedPixel(lx - 1, y) &&
      !visited[y * width + (lx - 1)] &&
      matches((y * width + (lx - 1)) * 4)
    ) {
      lx--;
    }
    let spanAbove = false;
    let spanBelow = false;
    for (let cx = lx; cx < width; cx++) {
      const pIdx = y * width + cx;
      if (visited[pIdx] || !isAllowedPixel(cx, y) || !matches(pIdx * 4)) break;
      visited[pIdx] = 1;
      const bi = pIdx * 4;
      pixels[bi] = fill.r;
      pixels[bi + 1] = fill.g;
      pixels[bi + 2] = fill.b;
      pixels[bi + 3] = fill.a;
      changed++;

      if (y > 0) {
        const upIdx = (y - 1) * width + cx;
        const upMatch =
          !visited[upIdx] && isAllowedPixel(cx, y - 1) && matches(upIdx * 4);
        if (!spanAbove && upMatch) {
          stack.push([cx, y - 1]);
          spanAbove = true;
        } else if (spanAbove && !upMatch) {
          spanAbove = false;
        }
      }
      if (y < height - 1) {
        const dnIdx = (y + 1) * width + cx;
        const dnMatch =
          !visited[dnIdx] && isAllowedPixel(cx, y + 1) && matches(dnIdx * 4);
        if (!spanBelow && dnMatch) {
          stack.push([cx, y + 1]);
          spanBelow = true;
        } else if (spanBelow && !dnMatch) {
          spanBelow = false;
        }
      }
    }
  }
  return changed;
}
