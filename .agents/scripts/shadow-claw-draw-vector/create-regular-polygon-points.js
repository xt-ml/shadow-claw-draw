/**
 * .agents/scripts/shadow-claw-draw-vector/create-regular-polygon-points.js
 */

/** @import { Point2D } from "../types.js" */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";

/**
 * Computes vertices for a regular N-sided polygon centered at `(cx, cy)`.
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius
 * @param {number} [sides=6]
 * @param {number} [rotationDeg=-90]
 * @returns {Point2D[]}
 */
export function createRegularPolygonPoints(
  cx,
  cy,
  radius,
  sides = 6,
  rotationDeg = -90,
) {
  const count = Math.max(3, Math.round(Number(sides) || 6));
  const r = Math.max(1, Number(radius) || 50);
  const startRad = ((Number(rotationDeg) || 0) * Math.PI) / 180;
  /** @type {Point2D[]} */
  const pts = [];
  for (let i = 0; i < count; i++) {
    const angle = startRad + (i * 2 * Math.PI) / count;
    pts.push({
      x: roundNum(cx + r * Math.cos(angle)),
      y: roundNum(cy + r * Math.sin(angle)),
    });
  }
  return pts;
}
