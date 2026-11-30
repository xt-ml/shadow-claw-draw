/**
 * .agents/scripts/shadow-claw-draw-bitmap/normalize-selection-rect.js
 */

/** @import { Point2D, Rect2D } from "../types.js" */

/**
 * Computes a positive-dimension integer `Rect2D` from two drag corner points.
 * @param {Point2D} start
 * @param {Point2D} end
 * @returns {Rect2D}
 */
export function normalizeSelectionRect(start, end) {
  const x = Math.min(start.x, end.x);
  const y = Math.min(start.y, end.y);
  const width = Math.abs(end.x - start.x);
  const height = Math.abs(end.y - start.y);
  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  };
}
