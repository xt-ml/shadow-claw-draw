/**
 * .agents/scripts/shadow-claw-draw-quantize/build-palette.js
 */

/** @import { GifFrameInput, QuantizePaletteResult } from "../types.js" */

/**
 * Histogram entry in CIE L*a*b* + sRGB space for median-box palette splitting.
 * @typedef {object} QuantizeColorEntry
 * @property {number} r
 * @property {number} g
 * @property {number} b
 * @property {number} count
 * @property {number} labL
 * @property {number} labA
 * @property {number} labB
 */

/**
 * Color quantization box partitioned along the highest perceptual variance axis.
 * @typedef {object} QuantizeColorBox
 * @property {QuantizeColorEntry[]} entries
 * @property {number} totalWeight
 * @property {number} meanL
 * @property {number} meanA
 * @property {number} meanB
 * @property {number} errL
 * @property {number} errA
 * @property {number} errB
 * @property {number} totalError
 */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { rgbToLab } from "./rgb-to-lab.js";
import { packColorKey } from "./pack-color-key.js";

/**
 * Builds variance statistics and perceptual axis errors for a color cluster.
 * @param {QuantizeColorEntry[]} entries
 * @returns {QuantizeColorBox}
 */
function makeBox(entries) {
  let minL = Infinity;
  let maxL = -Infinity;
  let minA = Infinity;
  let maxA = -Infinity;
  let minB = Infinity;
  let maxB = -Infinity;
  let totalWeight = 0;
  let sumL = 0;
  let sumA = 0;
  let sumB = 0;

  for (const e of entries) {
    if (e.labL < minL) minL = e.labL;
    if (e.labL > maxL) maxL = e.labL;
    if (e.labA < minA) minA = e.labA;
    if (e.labA > maxA) maxA = e.labA;
    if (e.labB < minB) minB = e.labB;
    if (e.labB > maxB) maxB = e.labB;
    totalWeight += e.count;
    sumL += e.labL * e.count;
    sumA += e.labA * e.count;
    sumB += e.labB * e.count;
  }

  const meanL = totalWeight > 0 ? sumL / totalWeight : 0;
  const meanA = totalWeight > 0 ? sumA / totalWeight : 0;
  const meanB = totalWeight > 0 ? sumB / totalWeight : 0;

  let errL = 0;
  let errA = 0;
  let errB = 0;
  for (const e of entries) {
    const dL = e.labL - meanL;
    const dA = e.labA - meanA;
    const dB = e.labB - meanB;
    errL += dL * dL * e.count;
    errA += dA * dA * e.count;
    errB += dB * dB * e.count;
  }

  // GIMP perceptual axis weights: L* 1.3, a* 2.4, b* 2.6 squared influence
  const wErrL = errL * 1.69;
  const wErrA = errA * 5.76;
  const wErrB = errB * 6.76;

  return {
    entries,
    totalWeight,
    meanL,
    meanA,
    meanB,
    errL: wErrL,
    errA: wErrA,
    errB: wErrB,
    totalError: entries.length > 1 ? wErrL + wErrA + wErrB : 0,
  };
}

/**
 * Splits a color box along the CIE L*a*b* axis with maximum weighted variance.
 * @param {QuantizeColorBox} box
 * @returns {[QuantizeColorBox, QuantizeColorBox]}
 */
function splitBox(box) {
  /** @type {"labL" | "labA" | "labB"} */
  let axis = "labL";
  let mean = box.meanL;
  if (box.errA >= box.errL && box.errA >= box.errB) {
    axis = "labA";
    mean = box.meanA;
  } else if (box.errB >= box.errL && box.errB >= box.errA) {
    axis = "labB";
    mean = box.meanB;
  }

  /** @type {QuantizeColorEntry[]} */
  const left = [];
  /** @type {QuantizeColorEntry[]} */
  const right = [];
  for (const e of box.entries) {
    if (e[axis] <= mean) left.push(e);
    else right.push(e);
  }

  if (left.length === 0 || right.length === 0) {
    const sorted = [...box.entries].sort((u, v) => u[axis] - v[axis]);
    const mid = Math.max(1, Math.floor(sorted.length / 2));
    return [makeBox(sorted.slice(0, mid)), makeBox(sorted.slice(mid))];
  }

  return [makeBox(left), makeBox(right)];
}

/**
 * Build a perceptual palette (2..256 colors) across one or more RGBA frames.
 * @param {Array<GifFrameInput | Uint8ClampedArray | Uint8Array> | GifFrameInput | Uint8ClampedArray | Uint8Array} rgbaFrames
 * @param {{ maxColors?: number, reserveTransparent?: boolean, alphaThreshold?: number }} [options]
 * @returns {QuantizePaletteResult}
 */
export function buildPalette(
  rgbaFrames,
  { maxColors = 256, reserveTransparent = true, alphaThreshold = 128 } = {},
) {
  const limit = clamp(Math.round(maxColors), 2, 256);
  const frames = Array.isArray(rgbaFrames) ? rgbaFrames : [rgbaFrames];

  /** @type {Map<number, number>} */
  const exactCounts = new Map();
  let hasTransparent = false;

  for (const frame of frames) {
    const rgba = frame && "rgba" in frame ? frame.rgba : frame;
    if (!rgba) continue;
    for (let i = 0; i < rgba.length; i += 4) {
      if (rgba[i + 3] < alphaThreshold) {
        hasTransparent = true;
        continue;
      }
      const key = packColorKey(rgba[i], rgba[i + 1], rgba[i + 2]);
      exactCounts.set(key, (exactCounts.get(key) || 0) + 1);
    }
  }

  const useTransparent = Boolean(reserveTransparent && hasTransparent);
  const transparentIndex = useTransparent ? 0 : -1;
  const maxOpaqueSlots = useTransparent ? limit - 1 : limit;

  /** @type {Array<[number, number, number]>} */
  let opaqueColors = [];
  if (exactCounts.size === 0) {
    opaqueColors = [[0, 0, 0]];
  } else if (exactCounts.size <= maxOpaqueSlots) {
    for (const key of exactCounts.keys()) {
      opaqueColors.push([(key >> 16) & 0xff, (key >> 8) & 0xff, key & 0xff]);
    }
  } else {
    // Quantize in 6-bit/channel histogram buckets if unique RGB colors exceed 16k
    /** @type {QuantizeColorEntry[]} */
    let entries;
    if (exactCounts.size > 16384) {
      /** @type {Map<number, { rSum: number, gSum: number, bSum: number, count: number }>} */
      const buckets = new Map();
      for (const [key, count] of exactCounts.entries()) {
        const r = (key >> 16) & 0xff;
        const g = (key >> 8) & 0xff;
        const b = key & 0xff;
        const bKey = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
        let bucket = buckets.get(bKey);
        if (!bucket) {
          bucket = { rSum: 0, gSum: 0, bSum: 0, count: 0 };
          buckets.set(bKey, bucket);
        }
        bucket.rSum += r * count;
        bucket.gSum += g * count;
        bucket.bSum += b * count;
        bucket.count += count;
      }
      entries = [];
      for (const b of buckets.values()) {
        const r = Math.round(b.rSum / b.count);
        const g = Math.round(b.gSum / b.count);
        const bl = Math.round(b.bSum / b.count);
        const lab = rgbToLab(r, g, bl);
        entries.push({
          r,
          g,
          b: bl,
          count: b.count,
          labL: lab.L,
          labA: lab.a,
          labB: lab.b,
        });
      }
    } else {
      entries = [];
      for (const [key, count] of exactCounts.entries()) {
        const r = (key >> 16) & 0xff;
        const g = (key >> 8) & 0xff;
        const b = key & 0xff;
        const lab = rgbToLab(r, g, b);
        entries.push({
          r,
          g,
          b,
          count,
          labL: lab.L,
          labA: lab.a,
          labB: lab.b,
        });
      }
    }

    const boxes = [makeBox(entries)];
    while (boxes.length < maxOpaqueSlots) {
      let bestIdx = -1;
      let bestErr = 0;
      for (let i = 0; i < boxes.length; i++) {
        if (boxes[i].entries.length > 1 && boxes[i].totalError > bestErr) {
          bestErr = boxes[i].totalError;
          bestIdx = i;
        }
      }
      if (bestIdx === -1) break;
      const target = boxes.splice(bestIdx, 1)[0];
      const [b1, b2] = splitBox(target);
      boxes.push(b1, b2);
    }

    const seen = new Set();
    for (const box of boxes) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      for (const e of box.entries) {
        rSum += e.r * e.count;
        gSum += e.g * e.count;
        bSum += e.b * e.count;
      }
      let r = clamp(Math.round(rSum / box.totalWeight), 0, 255);
      let g = clamp(Math.round(gSum / box.totalWeight), 0, 255);
      let b = clamp(Math.round(bSum / box.totalWeight), 0, 255);
      // GIMP black/white endpoint snap
      if (r <= 2 && g <= 2 && b <= 2) {
        r = g = b = 0;
      } else if (r >= 253 && g >= 253 && b >= 253) {
        r = g = b = 255;
      }
      const key = packColorKey(r, g, b);
      if (!seen.has(key)) {
        seen.add(key);
        opaqueColors.push([r, g, b]);
      }
    }
  }

  const colorCount = Math.max(
    2,
    (useTransparent ? 1 : 0) + opaqueColors.length,
  );
  const palette = new Uint8Array(colorCount * 3);
  const offset = useTransparent ? 1 : 0;
  for (let i = 0; i < opaqueColors.length; i++) {
    const slot = offset + i;
    palette[slot * 3] = opaqueColors[i][0];
    palette[slot * 3 + 1] = opaqueColors[i][1];
    palette[slot * 3 + 2] = opaqueColors[i][2];
  }

  const labTable = new Float32Array(colorCount * 3);
  for (let i = 0; i < colorCount; i++) {
    const lab = rgbToLab(
      palette[i * 3],
      palette[i * 3 + 1],
      palette[i * 3 + 2],
    );
    labTable[i * 3] = lab.L;
    labTable[i * 3 + 1] = lab.a;
    labTable[i * 3 + 2] = lab.b;
  }

  return {
    palette,
    labTable,
    colorCount,
    transparentIndex,
  };
}
