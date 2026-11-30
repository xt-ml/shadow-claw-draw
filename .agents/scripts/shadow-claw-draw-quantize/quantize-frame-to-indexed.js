/**
 * .agents/scripts/shadow-claw-draw-quantize/quantize-frame-to-indexed.js
 */

/** @import { QuantizeFrameOptions, QuantizePaletteResult } from "../types.js" */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { srgbToLinear } from "./srgb-to-linear.js";
import { linearToSrgb } from "./linear-to-srgb.js";
import { rgbToLab } from "./rgb-to-lab.js";
import { packColorKey } from "./pack-color-key.js";

// 8x8 Bayer threshold matrix normalized to [-0.5, 0.5)
/** @type {number[]} */
const BAYER_8X8 = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36,
  14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23,
  61, 29, 53, 21,
].map((v) => (v + 0.5) / 64 - 0.5);

/**
 * Finds the nearest opaque palette index using squared CIE L*a*b* distance with memoization.
 * @param {number} r
 * @param {number} g
 * @param {number} b
 * @param {QuantizePaletteResult} paletteInfo
 * @param {Map<number, number>} cache
 * @returns {number}
 */
function findNearestColorIndex(r, g, b, paletteInfo, cache) {
  const key = packColorKey(r, g, b);
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  const { labTable, colorCount, transparentIndex } = paletteInfo;
  const lab = rgbToLab(r, g, b);
  let bestIdx = transparentIndex === 0 ? 1 : 0;
  let bestDist = Infinity;

  for (let i = 0; i < colorCount; i++) {
    if (i === transparentIndex) continue;
    const dL = lab.L - labTable[i * 3];
    const dA = lab.a - labTable[i * 3 + 1];
    const dB = lab.b - labTable[i * 3 + 2];
    const dist = dL * dL + dA * dA + dB * dB;
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
      if (dist === 0) break;
    }
  }

  if (cache.size < 32768) {
    cache.set(key, bestIdx);
  }
  return bestIdx;
}

/**
 * Quantize a single RGBA frame into palette indices using the selected dither mode.
 * @param {Uint8ClampedArray | Uint8Array} rgba
 * @param {number} width
 * @param {number} height
 * @param {QuantizePaletteResult} paletteInfo
 * @param {QuantizeFrameOptions} [options]
 * @returns {Uint8Array}
 */
export function quantizeFrameToIndexed(
  rgba,
  width,
  height,
  paletteInfo,
  { dither = "bayer", alphaThreshold = 128 } = {},
) {
  const totalPixels = width * height;
  const indices = new Uint8Array(totalPixels);
  const { palette, transparentIndex } = paletteInfo;
  /** @type {Map<number, number>} */
  const cache = new Map();

  if (dither === "floyd-steinberg" || dither === "floyd-steinberg-low-bleed") {
    const lowBleed = dither === "floyd-steinberg-low-bleed";
    const linBuf = new Float32Array(totalPixels * 3);
    for (let i = 0; i < totalPixels; i++) {
      linBuf[i * 3] = srgbToLinear(rgba[i * 4]);
      linBuf[i * 3 + 1] = srgbToLinear(rgba[i * 4 + 1]);
      linBuf[i * 3 + 2] = srgbToLinear(rgba[i * 4 + 2]);
    }

    /**
     * @param {number} nx
     * @param {number} ny
     * @param {number} er
     * @param {number} eg
     * @param {number} eb
     * @param {number} weight
     */
    const diffuse = (nx, ny, er, eg, eb, weight) => {
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) return;
      const ni = ny * width + nx;
      if (rgba[ni * 4 + 3] < alphaThreshold) return;
      linBuf[ni * 3] = clamp(linBuf[ni * 3] + er * weight, 0, 1);
      linBuf[ni * 3 + 1] = clamp(linBuf[ni * 3 + 1] + eg * weight, 0, 1);
      linBuf[ni * 3 + 2] = clamp(linBuf[ni * 3 + 2] + eb * weight, 0, 1);
    };

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        if (rgba[i * 4 + 3] < alphaThreshold && transparentIndex >= 0) {
          indices[i] = transparentIndex;
          continue;
        }
        const sr = linearToSrgb(linBuf[i * 3]);
        const sg = linearToSrgb(linBuf[i * 3 + 1]);
        const sb = linearToSrgb(linBuf[i * 3 + 2]);
        const best = findNearestColorIndex(sr, sg, sb, paletteInfo, cache);
        indices[i] = best;

        const qr = srgbToLinear(palette[best * 3]);
        const qg = srgbToLinear(palette[best * 3 + 1]);
        const qb = srgbToLinear(palette[best * 3 + 2]);

        let er = linBuf[i * 3] - qr;
        let eg = linBuf[i * 3 + 1] - qg;
        let eb = linBuf[i * 3 + 2] - qb;
        if (lowBleed) {
          er = clamp(er, -0.2, 0.2);
          eg = clamp(eg, -0.2, 0.2);
          eb = clamp(eb, -0.2, 0.2);
        }

        diffuse(x + 1, y, er, eg, eb, 7 / 16);
        diffuse(x - 1, y + 1, er, eg, eb, 3 / 16);
        diffuse(x, y + 1, er, eg, eb, 5 / 16);
        diffuse(x + 1, y + 1, er, eg, eb, 1 / 16);
      }
    }
    return indices;
  }

  const useBayer = dither === "bayer";
  const bayerSpread = 28;

  for (let y = 0; y < height; y++) {
    const rowOff = (y & 7) * 8;
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (rgba[i * 4 + 3] < alphaThreshold && transparentIndex >= 0) {
        indices[i] = transparentIndex;
        continue;
      }
      let r = rgba[i * 4];
      let g = rgba[i * 4 + 1];
      let b = rgba[i * 4 + 2];
      if (useBayer) {
        const delta = BAYER_8X8[rowOff + (x & 7)] * bayerSpread;
        r = clamp(Math.round(r + delta), 0, 255);
        g = clamp(Math.round(g + delta), 0, 255);
        b = clamp(Math.round(b + delta), 0, 255);
      }
      indices[i] = findNearestColorIndex(r, g, b, paletteInfo, cache);
    }
  }
  return indices;
}
