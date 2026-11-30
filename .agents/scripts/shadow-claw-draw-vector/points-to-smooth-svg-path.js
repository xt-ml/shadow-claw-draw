/**
 * .agents/scripts/shadow-claw-draw-vector/points-to-smooth-svg-path.js
 */

/** @import { Point2D } from "../types.js" */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";

/**
 * Smooth freehand polyline into quadratic midpoint bezier SVG path.
 * @param {Point2D[]} points
 * @param {boolean} [closed=false]
 * @returns {string}
 */
export function pointsToSmoothSvgPath(points, closed = false) {
  if (!Array.isArray(points) || points.length === 0) return "";
  if (points.length === 1) {
    return `M ${roundNum(points[0].x)} ${roundNum(points[0].y)}`;
  }
  if (points.length === 2) {
    return `M ${roundNum(points[0].x)} ${roundNum(points[0].y)} L ${roundNum(points[1].x)} ${roundNum(points[1].y)}${closed ? " Z" : ""}`;
  }

  const parts = [`M ${roundNum(points[0].x)} ${roundNum(points[0].y)}`];
  for (let i = 1; i < points.length - 1; i++) {
    const midX = roundNum((points[i].x + points[i + 1].x) / 2);
    const midY = roundNum((points[i].y + points[i + 1].y) / 2);
    parts.push(
      `Q ${roundNum(points[i].x)} ${roundNum(points[i].y)} ${midX} ${midY}`,
    );
  }
  const last = points[points.length - 1];
  parts.push(`L ${roundNum(last.x)} ${roundNum(last.y)}`);
  if (closed) parts.push("Z");
  return parts.join(" ");
}
