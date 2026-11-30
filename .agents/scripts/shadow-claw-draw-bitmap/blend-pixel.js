/**
 * .agents/scripts/shadow-claw-draw-bitmap/blend-pixel.js
 */

/** @import { BlendMode } from "../types.js" */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";

/**
 * Evaluates a single color channel under a GIMP/Porter-Duff blend mode.
 * @param {number} b Backdrop channel (0..255).
 * @param {number} s Source channel (0..255).
 * @param {BlendMode} mode
 * @returns {number}
 */
function blendChannel(b, s, mode) {
  switch (mode) {
    case "multiply":
      return (b * s) / 255;
    case "screen":
      return 255 - ((255 - b) * (255 - s)) / 255;
    case "overlay":
      return b < 128
        ? (2 * b * s) / 255
        : 255 - (2 * (255 - b) * (255 - s)) / 255;
    case "darken":
      return Math.min(b, s);
    case "lighten":
      return Math.max(b, s);
    case "difference":
      return Math.abs(b - s);
    case "add":
      return Math.min(255, b + s);
    default:
      return s;
  }
}

/**
 * Porter-Duff source-over composites `src` onto `dst` with blend mode and layer opacity.
 * @param {[number, number, number, number] | number[] | Uint8ClampedArray} dst
 * @param {[number, number, number, number] | number[] | Uint8ClampedArray} src
 * @param {BlendMode} [mode="normal"]
 * @param {number} [layerOpacity=1]
 * @returns {[number, number, number, number]}
 */
export function blendPixel(dst, src, mode = "normal", layerOpacity = 1) {
  const sa = (src[3] / 255) * clamp(layerOpacity, 0, 1);
  if (sa <= 0) return [dst[0], dst[1], dst[2], dst[3]];
  const da = dst[3] / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return [0, 0, 0, 0];

  const br = da > 0 ? blendChannel(dst[0], src[0], mode) : src[0];
  const bg = da > 0 ? blendChannel(dst[1], src[1], mode) : src[1];
  const bb = da > 0 ? blendChannel(dst[2], src[2], mode) : src[2];

  const blendMix = da > 0 ? sa * da : 0;
  const srcOnly = sa * (1 - da);
  const dstOnly = da * (1 - sa);

  const r = Math.round(
    (srcOnly * src[0] + dstOnly * dst[0] + blendMix * br) / outA,
  );
  const g = Math.round(
    (srcOnly * src[1] + dstOnly * dst[1] + blendMix * bg) / outA,
  );
  const b = Math.round(
    (srcOnly * src[2] + dstOnly * dst[2] + blendMix * bb) / outA,
  );
  return [
    clamp(r, 0, 255),
    clamp(g, 0, 255),
    clamp(b, 0, 255),
    clamp(Math.round(outA * 255), 0, 255),
  ];
}
