/**
 * .agents/scripts/shadow-claw-draw-bitmap/find-bitmap-layer.js
 */

/** @import { BitmapDocument, BitmapLayer } from "../types.js" */

/**
 * Resolves a target bitmap layer by ID, falling back to layer index `0`.
 * @param {BitmapDocument} doc
 * @param {string | null | undefined} [layerId]
 * @returns {BitmapLayer}
 */
export function findBitmapLayer(doc, layerId) {
  return (
    (layerId ? doc.layers.find((l) => l.id === layerId) : undefined) ||
    doc.layers[0]
  );
}
