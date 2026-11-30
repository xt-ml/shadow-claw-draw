/**
 * .agents/scripts/shadow-claw-draw-tween/cubic-segments-to-nodes.js
 */

/** @import { BezierNode, CubicSegment } from "../types.js" */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";

/**
 * Converts cubic Bezier segments back into `BezierNode[]`.
 * @param {CubicSegment[]} segs
 * @param {boolean} [closed=false]
 * @returns {BezierNode[]}
 */
export function cubicSegmentsToNodes(segs, closed = false) {
  if (!segs || segs.length === 0) return [];
  /** @type {BezierNode[]} */
  const nodes = [];
  const count = closed ? segs.length : segs.length + 1;
  for (let i = 0; i < count; i++) {
    const prevSeg = i > 0 ? segs[i - 1] : closed ? segs[segs.length - 1] : null;
    const nextSeg = i < segs.length ? segs[i] : null;
    const anchor = nextSeg
      ? nextSeg.p0
      : /** @type {CubicSegment} */ (prevSeg).p3;
    nodes.push({
      x: roundNum(anchor.x),
      y: roundNum(anchor.y),
      type: "corner",
      handleIn: prevSeg
        ? { x: roundNum(prevSeg.p2.x), y: roundNum(prevSeg.p2.y) }
        : null,
      handleOut: nextSeg
        ? { x: roundNum(nextSeg.p1.x), y: roundNum(nextSeg.p1.y) }
        : null,
    });
  }
  return nodes;
}
