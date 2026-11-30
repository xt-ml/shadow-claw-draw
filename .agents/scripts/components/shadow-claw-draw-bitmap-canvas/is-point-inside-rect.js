/**
 * .agents/scripts/components/shadow-claw-draw-bitmap-canvas/is-point-inside-rect.js
 */

/** @import { Point2D, Rect2D } from "../../types.js" */

/**
 * Returns true if point `(pt.x, pt.y)` lies inside the pixel rectangle bounds.
 * @param {Point2D | null | undefined} pt
 * @param {Rect2D | null | undefined} rect
 * @returns {boolean}
 */
export function isPointInsideRect(pt, rect) {
  if (!pt || !rect || rect.width < 1 || rect.height < 1) return false;
  return (
    pt.x >= rect.x &&
    pt.x < rect.x + rect.width &&
    pt.y >= rect.y &&
    pt.y < rect.y + rect.height
  );
}
