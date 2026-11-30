/**
 * .agents/scripts/shadow-claw-draw-tween/interpolate-vector-element.js
 */

/** @import { Point2D, VectorElement } from "../types.js" */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { roundNum } from "../shadow-claw-draw-schema/round-num.js";
import { deepClone } from "../shadow-claw-draw-schema/deep-clone.js";
import { pathDataToNodes } from "../shadow-claw-draw-vector/path-data-to-nodes.js";
import { nodesToPathData } from "../shadow-claw-draw-vector/nodes-to-path-data.js";
import { normalizeVectorElement } from "../shadow-claw-draw-vector/normalize-vector-element.js";
import { lerp } from "./lerp.js";
import { interpolateColor } from "./interpolate-color.js";
import { alignCubicPaths } from "./align-cubic-paths.js";
import { cubicSegmentsToNodes } from "./cubic-segments-to-nodes.js";

/**
 * Linearly interpolates styling, transforms, geometry, and Bezier paths between two elements.
 * @param {VectorElement | null | undefined} elA
 * @param {VectorElement | null | undefined} elB
 * @param {number} t
 * @param {{ trajectoryOffset?: Point2D | null }} [options]
 * @returns {VectorElement}
 */
export function interpolateVectorElement(
  elA,
  elB,
  t,
  { trajectoryOffset = null } = {},
) {
  const u = clamp(Number(t) || 0, 0, 1);
  if (!elA) return deepClone(/** @type {VectorElement} */ (elB));
  if (!elB) return deepClone(elA);

  const out = deepClone(u >= 0.5 ? elB : elA);
  out.id = elA.id;
  out.opacity = roundNum(lerp(elA.opacity ?? 1, elB.opacity ?? 1, u));
  out.fillOpacity = roundNum(
    lerp(elA.fillOpacity ?? 1, elB.fillOpacity ?? 1, u),
  );
  out.strokeOpacity = roundNum(
    lerp(elA.strokeOpacity ?? 1, elB.strokeOpacity ?? 1, u),
  );
  out.strokeWidth = roundNum(
    lerp(elA.strokeWidth ?? 2, elB.strokeWidth ?? 2, u),
  );
  out.fill = interpolateColor(elA.fill, elB.fill, u);
  out.stroke = interpolateColor(elA.stroke, elB.stroke, u);

  const tA = elA.transform || {};
  const tB = elB.transform || {};
  out.transform = {
    tx: roundNum(lerp(tA.tx ?? 0, tB.tx ?? 0, u) + (trajectoryOffset?.x || 0)),
    ty: roundNum(lerp(tA.ty ?? 0, tB.ty ?? 0, u) + (trajectoryOffset?.y || 0)),
    rotate: roundNum(lerp(tA.rotate ?? 0, tB.rotate ?? 0, u)),
    scaleX: roundNum(lerp(tA.scaleX ?? 1, tB.scaleX ?? 1, u)),
    scaleY: roundNum(lerp(tA.scaleY ?? 1, tB.scaleY ?? 1, u)),
  };

  if (elA.type === elB.type) {
    /** @type {Array<"x" | "y" | "width" | "height" | "rx" | "ry" | "cx" | "cy" | "r" | "x1" | "y1" | "x2" | "y2" | "fontSize">} */
    const numKeys = [
      "x",
      "y",
      "width",
      "height",
      "rx",
      "ry",
      "cx",
      "cy",
      "r",
      "x1",
      "y1",
      "x2",
      "y2",
      "fontSize",
    ];
    for (const k of numKeys) {
      const aVal = elA[k];
      const bVal = elB[k];
      if (typeof aVal === "number" && typeof bVal === "number") {
        out[k] = roundNum(lerp(aVal, bVal, u));
      }
    }

    if (
      (elA.type === "polygon" ||
        elA.type === "star" ||
        elA.type === "polyline") &&
      Array.isArray(elA.points) &&
      Array.isArray(elB.points) &&
      elA.points.length === elB.points.length
    ) {
      const bPoints = elB.points;
      out.points = elA.points.map((pa, idx) => ({
        x: roundNum(lerp(pa.x, bPoints[idx].x, u)),
        y: roundNum(lerp(pa.y, bPoints[idx].y, u)),
      }));
    }

    if (elA.type === "path") {
      const nodesA =
        Array.isArray(elA.nodes) && elA.nodes.length > 0
          ? elA.nodes
          : pathDataToNodes(elA.d || "").nodes;
      const nodesB =
        Array.isArray(elB.nodes) && elB.nodes.length > 0
          ? elB.nodes
          : pathDataToNodes(elB.d || "").nodes;
      if (nodesA.length > 0 && nodesB.length > 0) {
        const closed = Boolean(elA.closed || elB.closed);
        const { segmentsA, segmentsB } = alignCubicPaths(
          nodesA,
          Boolean(elA.closed),
          nodesB,
          Boolean(elB.closed),
        );
        const blendedSegs = segmentsA.map((sa, idx) => {
          const sb = segmentsB[idx];
          return {
            p0: { x: lerp(sa.p0.x, sb.p0.x, u), y: lerp(sa.p0.y, sb.p0.y, u) },
            p1: { x: lerp(sa.p1.x, sb.p1.x, u), y: lerp(sa.p1.y, sb.p1.y, u) },
            p2: { x: lerp(sa.p2.x, sb.p2.x, u), y: lerp(sa.p2.y, sb.p2.y, u) },
            p3: { x: lerp(sa.p3.x, sb.p3.x, u), y: lerp(sa.p3.y, sb.p3.y, u) },
          };
        });
        out.nodes = cubicSegmentsToNodes(blendedSegs, closed);
        out.closed = closed;
        out.d = nodesToPathData(out.nodes, closed);
      }
    }

    if (
      elA.type === "group" &&
      Array.isArray(elA.children) &&
      Array.isArray(elB.children)
    ) {
      const mapB = new Map(elB.children.map((c) => [c.id, c]));
      out.children = elA.children.map((ca) => {
        const cb = mapB.get(ca.id);
        return cb
          ? interpolateVectorElement(ca, cb, u)
          : {
              ...deepClone(ca),
              opacity: roundNum((ca.opacity ?? 1) * (1 - u)),
            };
      });
    }
  }

  return normalizeVectorElement(out);
}
