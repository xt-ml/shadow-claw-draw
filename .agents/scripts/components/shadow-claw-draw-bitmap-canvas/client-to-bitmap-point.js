/**
 * .agents/scripts/components/shadow-claw-draw-bitmap-canvas/client-to-bitmap-point.js
 */

/** @import { Point2D } from "../../types.js" */

/**
 * Maps client pointer coordinates to pixel coordinates on the bitmap canvas.
 * @param {{
 *   clientX: number,
 *   clientY: number,
 *   rect: DOMRect | { left: number, top: number, width: number, height: number } | null | undefined,
 *   canvasWidth: number,
 *   canvasHeight: number,
 * }} params
 * @returns {Point2D}
 */
export function clientToBitmapPoint({
  clientX,
  clientY,
  rect,
  canvasWidth,
  canvasHeight,
}) {
  if (!rect || !rect.width || !rect.height) return { x: 0, y: 0 };
  const x = ((clientX - rect.left) * canvasWidth) / rect.width;
  const y = ((clientY - rect.top) * canvasHeight) / rect.height;
  return {
    x: Math.round(x * 100) / 100,
    y: Math.round(y * 100) / 100,
  };
}
