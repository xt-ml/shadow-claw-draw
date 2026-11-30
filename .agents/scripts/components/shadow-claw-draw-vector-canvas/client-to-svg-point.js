/**
 * .agents/scripts/components/shadow-claw-draw-vector-canvas/client-to-svg-point.js
 */

/** @import { Point2D, Rect2D } from "../../types.js" */

/**
 * Converts client pointer coordinates into SVG document viewBox coordinates.
 * @param {{
 *   clientX: number,
 *   clientY: number,
 *   rect: DOMRect | { left: number, top: number, width: number, height: number } | null | undefined,
 *   viewBox: Rect2D | null | undefined,
 * }} params
 * @returns {Point2D}
 */
export function clientToSvgPoint({ clientX, clientY, rect, viewBox }) {
  if (!rect || !rect.width || !rect.height || !viewBox) {
    return { x: 0, y: 0 };
  }
  const rx = (clientX - rect.left) / rect.width;
  const ry = (clientY - rect.top) / rect.height;
  return {
    x: Math.round((viewBox.x + rx * viewBox.width) * 100) / 100,
    y: Math.round((viewBox.y + ry * viewBox.height) * 100) / 100,
  };
}
