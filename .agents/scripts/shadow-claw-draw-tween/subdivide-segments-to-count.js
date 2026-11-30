/**
 * .agents/scripts/shadow-claw-draw-tween/subdivide-segments-to-count.js
 */

/** @import { CubicSegment } from "../types.js" */

import { subdivideCubicBezier } from "./subdivide-cubic-bezier.js";

/**
 * Subdivides the longest cubic segments iteratively until reaching `targetCount`.
 * @param {CubicSegment[]} segs
 * @param {number} targetCount
 * @returns {CubicSegment[]}
 */
export function subdivideSegmentsToCount(segs, targetCount) {
  const out = segs.map((s) => ({
    p0: { ...s.p0 },
    p1: { ...s.p1 },
    p2: { ...s.p2 },
    p3: { ...s.p3 },
  }));
  while (out.length < targetCount && out.length > 0) {
    // Split longest chord segment for balanced Inkscape-like distribution
    let maxIdx = 0;
    let maxLen = -1;
    for (let i = 0; i < out.length; i++) {
      const s = out[i];
      const len = Math.hypot(s.p3.x - s.p0.x, s.p3.y - s.p0.y);
      if (len > maxLen) {
        maxLen = len;
        maxIdx = i;
      }
    }
    const [left, right] = subdivideCubicBezier(
      out[maxIdx].p0,
      out[maxIdx].p1,
      out[maxIdx].p2,
      out[maxIdx].p3,
      0.5,
    );
    out.splice(maxIdx, 1, left, right);
  }
  return out;
}
