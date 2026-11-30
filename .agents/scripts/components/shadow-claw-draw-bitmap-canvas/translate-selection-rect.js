/**
 * .agents/scripts/components/shadow-claw-draw-bitmap-canvas/translate-selection-rect.js
 */

/** @import { BitmapSelection } from "../../types.js" */

/**
 * Translates an active bitmap selection marquee clamped to document dimensions.
 * @param {BitmapSelection | null | undefined} rect
 * @param {number} dx
 * @param {number} dy
 * @param {number} docWidth
 * @param {number} docHeight
 * @returns {BitmapSelection | null}
 */
export function translateSelectionRect(rect, dx, dy, docWidth, docHeight) {
  if (!rect) return null;
  const maxX = Math.max(0, docWidth - rect.width);
  const maxY = Math.max(0, docHeight - rect.height);
  return {
    ...rect,
    x: Math.max(0, Math.min(maxX, Math.round(rect.x + dx))),
    y: Math.max(0, Math.min(maxY, Math.round(rect.y + dy))),
  };
}
