/**
 * .agents/scripts/shadow-claw-draw-vector/create-vector-document.js
 */

/** @import { VectorDocument, VectorDocumentOptions } from "../types.js" */

import {
  VECTOR_SCHEMA_VERSION,
  DEFAULT_CANVAS_WIDTH,
  DEFAULT_CANVAS_HEIGHT,
  DEFAULT_VECTOR_BACKGROUND,
  MIN_CANVAS_SIZE,
  MAX_CANVAS_SIZE,
} from "../shadow-claw-draw-schema/constants.js";
import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { createVectorLayer } from "./create-vector-layer.js";

/**
 * Creates a schema v1 `VectorDocument` with a single default layer.
 * @param {VectorDocumentOptions} [options]
 * @returns {VectorDocument}
 */
export function createVectorDocument({
  width = DEFAULT_CANVAS_WIDTH,
  height = DEFAULT_CANVAS_HEIGHT,
  background = DEFAULT_VECTOR_BACKGROUND,
  name = "Untitled Vector",
} = {}) {
  const w = clamp(width, MIN_CANVAS_SIZE, MAX_CANVAS_SIZE);
  const h = clamp(height, MIN_CANVAS_SIZE, MAX_CANVAS_SIZE);
  return {
    schemaVersion: VECTOR_SCHEMA_VERSION,
    name: String(name || "Untitled Vector"),
    width: w,
    height: h,
    background: String(background || DEFAULT_VECTOR_BACKGROUND),
    viewBox: { x: 0, y: 0, width: w, height: h },
    defs: { gradients: [] },
    layers: [
      createVectorLayer({
        id: "layer_1",
        name: "Layer 1",
      }),
    ],
  };
}
