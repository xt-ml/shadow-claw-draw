/**
 * .agents/scripts/shadow-claw-draw-vector/normalize-vector-element.js
 */

/** @import { BezierNode, Point2D, VectorElement, VectorElementInput } from "../types.js" */

import { DEFAULT_STYLE } from "../shadow-claw-draw-schema/constants.js";
import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { roundNum } from "../shadow-claw-draw-schema/round-num.js";
import { createUid } from "../shadow-claw-draw-schema/create-uid.js";
import { deepClone } from "../shadow-claw-draw-schema/deep-clone.js";
import { nodesToPathData } from "./nodes-to-path-data.js";
import { pathDataToNodes } from "./path-data-to-nodes.js";
import { createRegularPolygonPoints } from "./create-regular-polygon-points.js";
import { createStarPoints } from "./create-star-points.js";

/**
 * Normalizes a partial or deserialized element specification into a complete `VectorElement`.
 * @param {VectorElementInput} [raw={}]
 * @returns {VectorElement}
 */
export function normalizeVectorElement(raw = {}) {
  const type = raw.type || "rect";
  /** @type {VectorElement} */
  const base = {
    id: raw.id || createUid("el"),
    type,
    name: raw.name || `${type.charAt(0).toUpperCase()}${type.slice(1)}`,
    fill: raw.fill !== undefined ? String(raw.fill) : DEFAULT_STYLE.fill,
    stroke:
      raw.stroke !== undefined ? String(raw.stroke) : DEFAULT_STYLE.stroke,
    strokeWidth: clamp(raw.strokeWidth ?? DEFAULT_STYLE.strokeWidth, 0, 200),
    fillOpacity: clamp(raw.fillOpacity ?? 1, 0, 1),
    strokeOpacity: clamp(raw.strokeOpacity ?? 1, 0, 1),
    strokeDasharray:
      raw.strokeDasharray !== undefined ? String(raw.strokeDasharray) : "",
    strokeLinecap: raw.strokeLinecap || DEFAULT_STYLE.strokeLinecap,
    strokeLinejoin: raw.strokeLinejoin || DEFAULT_STYLE.strokeLinejoin,
    opacity: clamp(raw.opacity ?? 1, 0, 1),
    visible: raw.visible !== false,
    locked: Boolean(raw.locked),
    transform: {
      tx: Number(raw.transform?.tx ?? 0) || 0,
      ty: Number(raw.transform?.ty ?? 0) || 0,
      rotate: Number(raw.transform?.rotate ?? 0) || 0,
      scaleX: Number(raw.transform?.scaleX ?? 1) || 1,
      scaleY: Number(raw.transform?.scaleY ?? 1) || 1,
    },
  };

  if (type === "rect") {
    return {
      ...base,
      x: roundNum(raw.x ?? 0),
      y: roundNum(raw.y ?? 0),
      width: Math.max(0, roundNum(raw.width ?? 100)),
      height: Math.max(0, roundNum(raw.height ?? 80)),
      rx: Math.max(0, roundNum(raw.rx ?? 0)),
      ry: Math.max(0, roundNum(raw.ry ?? raw.rx ?? 0)),
    };
  }
  if (type === "ellipse") {
    return {
      ...base,
      cx: roundNum(raw.cx ?? 100),
      cy: roundNum(raw.cy ?? 100),
      rx: Math.max(0, roundNum(raw.rx ?? 50)),
      ry: Math.max(0, roundNum(raw.ry ?? 35)),
    };
  }
  if (type === "circle") {
    return {
      ...base,
      cx: roundNum(raw.cx ?? 100),
      cy: roundNum(raw.cy ?? 100),
      r: Math.max(0, roundNum(raw.r ?? 40)),
    };
  }
  if (type === "line") {
    return {
      ...base,
      fill: "none",
      x1: roundNum(raw.x1 ?? 0),
      y1: roundNum(raw.y1 ?? 0),
      x2: roundNum(raw.x2 ?? 100),
      y2: roundNum(raw.y2 ?? 100),
    };
  }
  if (type === "polygon") {
    const sides = Math.max(3, Math.round(raw.sides ?? 6));
    const cx = roundNum(raw.cx ?? 100);
    const cy = roundNum(raw.cy ?? 100);
    const radius = Math.max(1, roundNum(raw.radius ?? 50));
    /** @type {Point2D[]} */
    const points = Array.isArray(raw.points)
      ? raw.points.map((p) => ({ x: roundNum(p.x), y: roundNum(p.y) }))
      : createRegularPolygonPoints(cx, cy, radius, sides, raw.rotation ?? -90);
    return { ...base, cx, cy, radius, sides, points };
  }
  if (type === "star") {
    const pointsCount = Math.max(3, Math.round(raw.pointsCount ?? 5));
    const cx = roundNum(raw.cx ?? 100);
    const cy = roundNum(raw.cy ?? 100);
    const outerRadius = Math.max(2, roundNum(raw.outerRadius ?? 50));
    const innerRadius = Math.max(
      1,
      roundNum(raw.innerRadius ?? outerRadius * 0.45),
    );
    /** @type {Point2D[]} */
    const points = Array.isArray(raw.points)
      ? raw.points.map((p) => ({ x: roundNum(p.x), y: roundNum(p.y) }))
      : createStarPoints(
          cx,
          cy,
          outerRadius,
          innerRadius,
          pointsCount,
          raw.rotation ?? -90,
        );
    return { ...base, cx, cy, outerRadius, innerRadius, pointsCount, points };
  }
  if (type === "polyline") {
    /** @type {Point2D[]} */
    const points = Array.isArray(raw.points)
      ? raw.points.map((p) => ({ x: roundNum(p.x), y: roundNum(p.y) }))
      : [];
    return {
      ...base,
      fill: raw.fill !== undefined ? String(raw.fill) : "none",
      points,
    };
  }
  if (type === "path") {
    /** @type {BezierNode[] | null} */
    let nodes = Array.isArray(raw.nodes) ? deepClone(raw.nodes) : null;
    let closed = Boolean(raw.closed);
    let d = typeof raw.d === "string" ? raw.d : "";
    if (nodes && !d) {
      d = nodesToPathData(nodes, closed);
    } else if (d && !nodes) {
      const parsed = pathDataToNodes(d);
      nodes = parsed.nodes;
      closed = parsed.closed;
    } else if (!nodes) {
      nodes = [];
    }
    return {
      ...base,
      fill: raw.fill !== undefined ? String(raw.fill) : "none",
      d,
      nodes,
      closed,
    };
  }
  if (type === "text") {
    return {
      ...base,
      fill: raw.fill !== undefined ? String(raw.fill) : "#0f172a",
      stroke: raw.stroke !== undefined ? String(raw.stroke) : "none",
      strokeWidth: clamp(raw.strokeWidth ?? 0, 0, 50),
      x: roundNum(raw.x ?? 40),
      y: roundNum(raw.y ?? 60),
      text: String(raw.text ?? "Text"),
      fontFamily: String(raw.fontFamily || "sans-serif"),
      fontSize: clamp(raw.fontSize ?? 24, 4, 512),
      fontWeight: String(raw.fontWeight || "600"),
      textAnchor: String(raw.textAnchor || "start"),
    };
  }
  if (type === "image") {
    return {
      ...base,
      fill: "none",
      stroke: "none",
      strokeWidth: 0,
      x: roundNum(raw.x ?? 0),
      y: roundNum(raw.y ?? 0),
      width: Math.max(1, roundNum(raw.width ?? 256)),
      height: Math.max(1, roundNum(raw.height ?? 256)),
      href: String(raw.href || ""),
      preserveAspectRatio: String(raw.preserveAspectRatio || "xMidYMid meet"),
    };
  }
  if (type === "group") {
    return {
      ...base,
      fill: "none",
      stroke: "none",
      strokeWidth: 0,
      children: Array.isArray(raw.children)
        ? raw.children.map((c) => normalizeVectorElement(c))
        : [],
    };
  }
  return base;
}
