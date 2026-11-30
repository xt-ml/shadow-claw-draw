/**
 * .agents/scripts/shadow-claw-draw-bitmap/clamp-selection-to-doc.js
 */

/** @import { BitmapSelection } from "../types.js" */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";

/**
 * Clamps a rectangular selection to document boundaries, returning `null` if empty.
 * @param {Partial<BitmapSelection> | null | undefined} rect
 * @param {number} docWidth
 * @param {number} docHeight
 * @returns {BitmapSelection | null}
 */
export function clampSelectionToDoc(rect, docWidth, docHeight) {
  if (!rect || typeof rect !== "object") return null;
  const rawX = Math.round(rect.x || 0);
  const rawY = Math.round(rect.y || 0);
  const rawW = Math.round(rect.width || 0);
  const rawH = Math.round(rect.height || 0);
  const x0 = clamp(rawX, 0, docWidth);
  const y0 = clamp(rawY, 0, docHeight);
  const x1 = clamp(rawX + rawW, 0, docWidth);
  const y1 = clamp(rawY + rawH, 0, docHeight);
  const width = x1 - x0;
  const height = y1 - y0;
  if (width < 1 || height < 1) return null;
  return {
    x: x0,
    y: y0,
    width,
    height,
    inverted: Boolean(rect.inverted),
  };
}
