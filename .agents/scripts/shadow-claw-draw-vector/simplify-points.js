/**
 * .agents/scripts/shadow-claw-draw-vector/simplify-points.js
 */

/** @import { Point2D } from "../types.js" */

/**
 * Computes perpendicular distance from `pt` to segment `[lineStart, lineEnd]`.
 * @param {Point2D} pt
 * @param {Point2D} lineStart
 * @param {Point2D} lineEnd
 * @returns {number}
 */
function perpendicularDistance(pt, lineStart, lineEnd) {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  const magSq = dx * dx + dy * dy;
  if (magSq === 0) {
    return Math.hypot(pt.x - lineStart.x, pt.y - lineStart.y);
  }
  const num = Math.abs(
    dy * pt.x - dx * pt.y + lineEnd.x * lineStart.y - lineEnd.y * lineStart.x,
  );
  return num / Math.sqrt(magSq);
}

/**
 * Ramer-Douglas-Peucker polyline simplification.
 * @param {Point2D[]} points
 * @param {number} [tolerance=1.5]
 * @returns {Point2D[]}
 */
export function simplifyPoints(points, tolerance = 1.5) {
  if (!Array.isArray(points) || points.length <= 2) {
    return Array.isArray(points) ? points.slice() : [];
  }
  let maxDist = 0;
  let index = 0;
  const end = points.length - 1;
  for (let i = 1; i < end; i++) {
    const d = perpendicularDistance(points[i], points[0], points[end]);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > tolerance) {
    const left = simplifyPoints(points.slice(0, index + 1), tolerance);
    const right = simplifyPoints(points.slice(index), tolerance);
    return left.slice(0, -1).concat(right);
  }
  return [points[0], points[end]];
}
