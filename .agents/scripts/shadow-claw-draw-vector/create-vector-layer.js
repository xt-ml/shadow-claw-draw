/**
 * .agents/scripts/shadow-claw-draw-vector/create-vector-layer.js
 */

/** @import { VectorLayer, VectorLayerOptions } from "../types.js" */

import { BLEND_MODES } from "../shadow-claw-draw-schema/constants.js";
import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { createUid } from "../shadow-claw-draw-schema/create-uid.js";

/**
 * Creates a normalized `VectorLayer`.
 * @param {VectorLayerOptions} [options]
 * @returns {VectorLayer}
 */
export function createVectorLayer(options = {}) {
  return {
    id: options.id || createUid("layer"),
    name: String(options.name || "Layer"),
    visible: options.visible !== false,
    locked: Boolean(options.locked),
    opacity: clamp(options.opacity ?? 1, 0, 1),
    blendMode:
      options.blendMode && BLEND_MODES.includes(options.blendMode)
        ? options.blendMode
        : "normal",
    items: Array.isArray(options.items) ? options.items : [],
  };
}
