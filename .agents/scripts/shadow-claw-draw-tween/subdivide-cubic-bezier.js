/**
 * .agents/scripts/shadow-claw-draw-tween/subdivide-cubic-bezier.js
 */

/** @import { CubicSegment, Point2D } from "../types.js" */

import { lerp } from "./lerp.js";

/**
 * De Casteljau subdivision of a cubic Bezier segment at parameter t in [0, 1].
 * @param {Point2D} p0
 * @param {Point2D} p1
 * @param {Point2D} p2
 * @param {Point2D} p3
 * @param {number} [t=0.5]
 * @returns {[CubicSegment, CubicSegment]}
 */
export function subdivideCubicBezier(p0, p1, p2, p3, t = 0.5) {
  /**
   * @param {Point2D} a
   * @param {Point2D} b
   * @param {number} u
   * @returns {Point2D}
   */
  const mix = (a, b, u) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) });
  const q0 = mix(p0, p1, t);
  const q1 = mix(p1, p2, t);
  const q2 = mix(p2, p3, t);
  const r0 = mix(q0, q1, t);
  const r1 = mix(q1, q2, t);
  const s = mix(r0, r1, t);
  return [
    { p0: { ...p0 }, p1: q0, p2: r0, p3: s },
    { p0: s, p1: r1, p2: q2, p3: { ...p3 } },
  ];
}
