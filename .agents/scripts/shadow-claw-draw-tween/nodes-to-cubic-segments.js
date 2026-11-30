/**
 * .agents/scripts/shadow-claw-draw-tween/nodes-to-cubic-segments.js
 */

/** @import { BezierNode, CubicSegment } from "../types.js" */

import { lerp } from "./lerp.js";

/**
 * Converts editable Bezier nodes into cubic Bezier segments.
 * @param {BezierNode[]} nodes
 * @param {boolean} [closed=false]
 * @returns {CubicSegment[]}
 */
export function nodesToCubicSegments(nodes, closed = false) {
  if (!Array.isArray(nodes) || nodes.length === 0) return [];
  if (nodes.length === 1) {
    const p = { x: nodes[0].x, y: nodes[0].y };
    return [{ p0: p, p1: p, p2: p, p3: p }];
  }
  /** @type {CubicSegment[]} */
  const segs = [];
  const limit = closed ? nodes.length : nodes.length - 1;
  for (let i = 0; i < limit; i++) {
    const a = nodes[i];
    const b = nodes[(i + 1) % nodes.length];
    const p0 = { x: a.x, y: a.y };
    const p3 = { x: b.x, y: b.y };
    const p1 = a.handleOut
      ? { x: a.handleOut.x, y: a.handleOut.y }
      : { x: lerp(p0.x, p3.x, 1 / 3), y: lerp(p0.y, p3.y, 1 / 3) };
    const p2 = b.handleIn
      ? { x: b.handleIn.x, y: b.handleIn.y }
      : { x: lerp(p0.x, p3.x, 2 / 3), y: lerp(p0.y, p3.y, 2 / 3) };
    segs.push({ p0, p1, p2, p3 });
  }
  return segs;
}
