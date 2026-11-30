/**
 * .agents/scripts/shadow-claw-draw-vector/create-star-points.js
 */

/** @import { Point2D } from "../types.js" */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";

/**
 * Computes alternating outer/inner vertices for a star polygon centered at `(cx, cy)`.
 * @param {number} cx
 * @param {number} cy
 * @param {number} outerRadius
 * @param {number} innerRadius
 * @param {number} [pointsCount=5]
 * @param {number} [rotationDeg=-90]
 * @returns {Point2D[]}
 */
export function createStarPoints(
  cx,
  cy,
  outerRadius,
  innerRadius,
  pointsCount = 5,
  rotationDeg = -90,
) {
  const spikes = Math.max(3, Math.round(Number(pointsCount) || 5));
  const rOut = Math.max(2, Number(outerRadius) || 50);
  const rIn = Math.max(1, Number(innerRadius) || rOut * 0.45);
  const startRad = ((Number(rotationDeg) || 0) * Math.PI) / 180;
  /** @type {Point2D[]} */
  const pts = [];
  const total = spikes * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? rOut : rIn;
    const angle = startRad + (i * Math.PI) / spikes;
    pts.push({
      x: roundNum(cx + r * Math.cos(angle)),
      y: roundNum(cy + r * Math.sin(angle)),
    });
  }
  return pts;
}
