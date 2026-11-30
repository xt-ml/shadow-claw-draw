/**
 * .agents/scripts/shadow-claw-draw-bitmap/create-bitmap-layer.js
 */

/** @import { BitmapLayer, BitmapLayerOptions } from "../types.js" */

import {
  BLEND_MODES,
  MAX_CANVAS_SIZE,
} from "../shadow-claw-draw-schema/constants.js";
import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { createUid } from "../shadow-claw-draw-schema/create-uid.js";
import { createFilledBuffer } from "./create-filled-buffer.js";

/**
 * Creates a normalized `BitmapLayer` with a freshly allocated RGBA pixel buffer.
 * @param {BitmapLayerOptions} [options]
 * @returns {BitmapLayer}
 */
export function createBitmapLayer({
  id,
  name = "Layer",
  width = 800,
  height = 600,
  fill = "transparent",
  visible = true,
  locked = false,
  opacity = 1,
  blendMode = "normal",
  offsetX = 0,
  offsetY = 0,
  pixels = null,
} = {}) {
  const w = clamp(Math.round(width), 1, MAX_CANVAS_SIZE);
  const h = clamp(Math.round(height), 1, MAX_CANVAS_SIZE);
  const data =
    pixels instanceof Uint8ClampedArray && pixels.length === w * h * 4
      ? new Uint8ClampedArray(pixels)
      : createFilledBuffer(w, h, fill);

  return {
    id: id || createUid("blayer"),
    name: String(name || "Layer"),
    width: w,
    height: h,
    visible: visible !== false,
    locked: Boolean(locked),
    opacity: clamp(opacity ?? 1, 0, 1),
    blendMode: BLEND_MODES.includes(blendMode) ? blendMode : "normal",
    offsetX: Math.round(offsetX || 0),
    offsetY: Math.round(offsetY || 0),
    pixels: data,
  };
}
