/**
 * .agents/scripts/shadow-claw-draw-bitmap/doc-to-layer-point.js
 */

/** @import { BitmapLayer, Point2D } from "../types.js" */

/**
 * Converts a document-space coordinate into a layer's local buffer coordinate.
 * @param {Pick<BitmapLayer, "offsetX" | "offsetY"> | null | undefined} layer
 * @param {Point2D | null | undefined} pt
 * @returns {Point2D}
 */
export function docToLayerPoint(layer, pt) {
  const ox = layer?.offsetX || 0;
  const oy = layer?.offsetY || 0;
  return {
    x: (pt?.x ?? 0) - ox,
    y: (pt?.y ?? 0) - oy,
  };
}
