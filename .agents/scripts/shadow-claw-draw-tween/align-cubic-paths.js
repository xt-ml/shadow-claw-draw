/**
 * .agents/scripts/shadow-claw-draw-tween/align-cubic-paths.js
 */

/** @import { BezierNode, CubicSegment } from "../types.js" */

import { nodesToCubicSegments } from "./nodes-to-cubic-segments.js";
import { subdivideSegmentsToCount } from "./subdivide-segments-to-count.js";

/**
 * Align two vector paths onto identical cubic Bezier segment counts (Inkscape LPE Interpolate style).
 * @param {BezierNode[]} nodesA
 * @param {boolean} closedA
 * @param {BezierNode[]} nodesB
 * @param {boolean} closedB
 * @returns {{ segmentsA: CubicSegment[], segmentsB: CubicSegment[] }}
 */
export function alignCubicPaths(nodesA, closedA, nodesB, closedB) {
  const segsA = nodesToCubicSegments(nodesA, closedA);
  const segsB = nodesToCubicSegments(nodesB, closedB);
  const target = Math.max(segsA.length, segsB.length, 1);
  return {
    segmentsA: subdivideSegmentsToCount(segsA, target),
    segmentsB: subdivideSegmentsToCount(segsB, target),
  };
}
