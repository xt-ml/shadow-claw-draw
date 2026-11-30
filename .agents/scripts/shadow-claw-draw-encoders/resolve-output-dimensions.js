/**
 * .agents/scripts/shadow-claw-draw-encoders/resolve-output-dimensions.js
 */

/** @import { ResolutionPreset } from "../types.js" */

import {
  MIN_CANVAS_SIZE,
  MAX_CANVAS_SIZE,
} from "../shadow-claw-draw-schema/constants.js";
import { clamp } from "../shadow-claw-draw-schema/clamp.js";

/** @type {Record<string, { width: number, height: number }>} */
const OUTPUT_RESOLUTION_BOXES = {
  "360p": { width: 640, height: 360 },
  "480p": { width: 854, height: 480 },
  "720p": { width: 1280, height: 720 },
  "1080p": { width: 1920, height: 1080 },
  "square-512": { width: 512, height: 512 },
  "square-1080": { width: 1080, height: 1080 },
};

/**
 * Computes aspect-preserving export dimensions for preset, custom, or max-edge constraints.
 * @param {{
 *   srcWidth?: number,
 *   srcHeight?: number,
 *   resolutionPreset?: ResolutionPreset | string,
 *   outputWidth?: number,
 *   outputHeight?: number,
 *   resizeMax?: number,
 *   ensureEven?: boolean,
 * }} [options]
 * @returns {{ width: number, height: number }}
 */
export function resolveOutputDimensions({
  srcWidth,
  srcHeight,
  resolutionPreset = "source",
  outputWidth = 0,
  outputHeight = 0,
  resizeMax = 0,
  ensureEven = false,
} = {}) {
  const sw = clamp(
    Math.round(srcWidth || 512),
    MIN_CANVAS_SIZE,
    MAX_CANVAS_SIZE,
  );
  const sh = clamp(
    Math.round(srcHeight || 512),
    MIN_CANVAS_SIZE,
    MAX_CANVAS_SIZE,
  );
  let w = sw;
  let h = sh;

  const box = OUTPUT_RESOLUTION_BOXES[resolutionPreset];
  if (box) {
    const scale = Math.min(box.width / sw, box.height / sh);
    w = Math.round(sw * scale);
    h = Math.round(sh * scale);
  } else if (resolutionPreset === "custom") {
    const reqW = Number(outputWidth) > 0 ? Math.round(Number(outputWidth)) : 0;
    const reqH =
      Number(outputHeight) > 0 ? Math.round(Number(outputHeight)) : 0;
    if (reqW > 0 && reqH > 0) {
      w = reqW;
      h = reqH;
    } else if (reqW > 0) {
      w = reqW;
      h = Math.round((sh * reqW) / sw);
    } else if (reqH > 0) {
      h = reqH;
      w = Math.round((sw * reqH) / sh);
    }
  }

  const maxEdge = Number(resizeMax) > 0 ? Math.round(Number(resizeMax)) : 0;
  if (maxEdge > 0 && Math.max(w, h) > maxEdge) {
    const scale = maxEdge / Math.max(w, h);
    w = Math.round(w * scale);
    h = Math.round(h * scale);
  }

  w = clamp(w, MIN_CANVAS_SIZE, MAX_CANVAS_SIZE);
  h = clamp(h, MIN_CANVAS_SIZE, MAX_CANVAS_SIZE);

  if (ensureEven) {
    w = clamp(Math.round(w / 2) * 2, MIN_CANVAS_SIZE, MAX_CANVAS_SIZE);
    h = clamp(Math.round(h / 2) * 2, MIN_CANVAS_SIZE, MAX_CANVAS_SIZE);
  }

  return { width: w, height: h };
}
