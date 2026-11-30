/**
 * .agents/scripts/shadow-claw-draw-bitmap/create-bitmap-document.js
 */

/** @import { BitmapDocument, BitmapDocumentOptions } from "../types.js" */

import {
  BITMAP_SCHEMA_VERSION,
  MAX_CANVAS_SIZE,
} from "../shadow-claw-draw-schema/constants.js";
import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { DEFAULT_SHADOW_COLOR } from "../shadow-claw-draw-filters/constants.js";
import { createDefaultFilters } from "../shadow-claw-draw-filters/create-default-filters.js";
import { createBitmapLayer } from "./create-bitmap-layer.js";

/**
 * Creates a schema v1 `BitmapDocument` with a single Background layer.
 * @param {BitmapDocumentOptions} [options]
 * @returns {BitmapDocument}
 */
export function createBitmapDocument({
  width = 800,
  height = 600,
  background = "#ffffff",
  name = "Untitled Bitmap",
} = {}) {
  const w = clamp(Math.round(width), 1, MAX_CANVAS_SIZE);
  const h = clamp(Math.round(height), 1, MAX_CANVAS_SIZE);

  return {
    schemaVersion: BITMAP_SCHEMA_VERSION,
    name: String(name || "Untitled Bitmap"),
    width: w,
    height: h,
    background: String(background || "#ffffff"),
    filters: createDefaultFilters(),
    shadowColor: DEFAULT_SHADOW_COLOR,
    selection: null,
    isCropped: false,
    rotation: 0,
    isFlippedH: false,
    isFlippedV: false,
    layers: [
      createBitmapLayer({
        id: "blayer_1",
        name: "Background",
        width: w,
        height: h,
        fill: background,
      }),
    ],
  };
}
