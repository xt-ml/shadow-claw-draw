/**
 * .agents/scripts/shadow-claw-draw-bitmap/apply-levels-and-desaturate.js
 */

/** @import { LevelsDesaturateOptions } from "../types.js" */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { isDocPointSelected } from "./is-doc-point-selected.js";

/**
 * Applies black/white/gamma levels, grayscale desaturation, and color inversion.
 * @param {Uint8ClampedArray} pixels
 * @param {LevelsDesaturateOptions} [options]
 * @returns {Uint8ClampedArray}
 */
export function applyLevelsAndDesaturate(
  pixels,
  {
    black = 0,
    white = 255,
    gamma = 1,
    desaturate = false,
    invert = false,
    width = 0,
    height = 0,
    offsetX = 0,
    offsetY = 0,
    selection = null,
  } = {},
) {
  const out = new Uint8ClampedArray(pixels.length);
  const span = Math.max(1, white - black);
  const invGamma = 1 / clamp(gamma, 0.1, 10);
  const hasSelMask = Boolean(selection && width > 0 && height > 0);

  for (let i = 0; i < pixels.length; i += 4) {
    if (hasSelMask) {
      const pxIndex = i / 4;
      const lx = pxIndex % width;
      const ly = Math.floor(pxIndex / width);
      if (!isDocPointSelected(lx + offsetX, ly + offsetY, selection)) {
        out[i] = pixels[i];
        out[i + 1] = pixels[i + 1];
        out[i + 2] = pixels[i + 2];
        out[i + 3] = pixels[i + 3];
        continue;
      }
    }

    let r = pixels[i];
    let g = pixels[i + 1];
    let b = pixels[i + 2];

    if (black !== 0 || white !== 255 || gamma !== 1) {
      r = Math.pow(clamp((r - black) / span, 0, 1), invGamma) * 255;
      g = Math.pow(clamp((g - black) / span, 0, 1), invGamma) * 255;
      b = Math.pow(clamp((b - black) / span, 0, 1), invGamma) * 255;
    }

    if (desaturate) {
      const lum = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
      r = g = b = lum;
    }

    if (invert) {
      r = 255 - r;
      g = 255 - g;
      b = 255 - b;
    }

    out[i] = clamp(Math.round(r), 0, 255);
    out[i + 1] = clamp(Math.round(g), 0, 255);
    out[i + 2] = clamp(Math.round(b), 0, 255);
    out[i + 3] = pixels[i + 3];
  }
  return out;
}
