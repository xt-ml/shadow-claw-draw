/**
 * .agents/scripts/shadow-claw-draw-tween/sample-trajectory-path.js
 */

/** @import { CubicSegment, Point2D } from "../types.js" */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { roundNum } from "../shadow-claw-draw-schema/round-num.js";
import { pathDataToNodes } from "../shadow-claw-draw-vector/path-data-to-nodes.js";
import { lerp } from "./lerp.js";
import { nodesToCubicSegments } from "./nodes-to-cubic-segments.js";

/**
 * Evaluates a cubic Bezier segment at local parameter `t` in `[0, 1]`.
 * @param {CubicSegment} seg
 * @param {number} t
 * @returns {Point2D}
 */
function evalCubicPoint(seg, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x:
      mt2 * mt * seg.p0.x +
      3 * mt2 * t * seg.p1.x +
      3 * mt * t2 * seg.p2.x +
      t2 * t * seg.p3.x,
    y:
      mt2 * mt * seg.p0.y +
      3 * mt2 * t * seg.p1.y +
      3 * mt * t2 * seg.p2.y +
      t2 * t * seg.p3.y,
  };
}

/**
 * Sample an SVG path string at t in [0, 1] with optional equidistant arc-length parametrization.
 * @param {string} pathData
 * @param {number} t
 * @param {boolean} [equidistant=true]
 * @returns {Point2D}
 */
export function sampleTrajectoryPath(pathData, t, equidistant = true) {
  const u = clamp(Number(t) || 0, 0, 1);
  if (!pathData || typeof pathData !== "string") return { x: 0, y: 0 };
  const parsed = pathDataToNodes(pathData);
  const segs = nodesToCubicSegments(parsed.nodes, parsed.closed);
  if (segs.length === 0) return { x: 0, y: 0 };

  if (!equidistant) {
    const scaled = u * segs.length;
    const idx = Math.min(segs.length - 1, Math.floor(scaled));
    const localT = scaled - idx;
    return evalCubicPoint(segs[idx], localT);
  }

  const samplesPerSeg = 16;
  /** @type {Point2D[]} */
  const pts = [];
  const cumLen = [0];
  let totalLen = 0;

  for (let s = 0; s < segs.length; s++) {
    for (let k = s === 0 ? 0 : 1; k <= samplesPerSeg; k++) {
      const p = evalCubicPoint(segs[s], k / samplesPerSeg);
      if (pts.length > 0) {
        const prev = pts[pts.length - 1];
        totalLen += Math.hypot(p.x - prev.x, p.y - prev.y);
        cumLen.push(totalLen);
      }
      pts.push(p);
    }
  }

  if (totalLen <= 1e-6) return pts[0] || { x: 0, y: 0 };
  const targetDist = u * totalLen;
  let lo = 0;
  let hi = cumLen.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (cumLen[mid] <= targetDist) lo = mid;
    else hi = mid;
  }
  const span = cumLen[hi] - cumLen[lo];
  const frac = span > 1e-9 ? (targetDist - cumLen[lo]) / span : 0;
  return {
    x: roundNum(lerp(pts[lo].x, pts[hi].x, frac)),
    y: roundNum(lerp(pts[lo].y, pts[hi].y, frac)),
  };
}
