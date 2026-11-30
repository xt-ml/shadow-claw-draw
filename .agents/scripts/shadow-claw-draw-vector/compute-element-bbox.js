/**
 * .agents/scripts/shadow-claw-draw-vector/compute-element-bbox.js
 */

/** @import { BBox, VectorElement } from "../types.js" */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";
import { parseSvgPathData } from "./parse-svg-path-data.js";
import { computeSelectionBBox } from "./compute-selection-bbox.js";

/**
 * Computes the axis-aligned bounding box of a single vector element.
 * @param {VectorElement | null | undefined} el
 * @returns {BBox}
 */
export function computeElementBBox(el) {
  if (!el) return { x: 0, y: 0, width: 0, height: 0 };
  const tx = Number(el.transform?.tx ?? 0) || 0;
  const ty = Number(el.transform?.ty ?? 0) || 0;
  /** @type {BBox} */
  let box;

  switch (el.type) {
    case "rect":
    case "image":
      box = {
        x: el.x ?? 0,
        y: el.y ?? 0,
        width: el.width ?? 0,
        height: el.height ?? 0,
      };
      break;
    case "ellipse": {
      const rx = el.rx ?? 0;
      const ry = el.ry ?? 0;
      box = {
        x: (el.cx ?? 0) - rx,
        y: (el.cy ?? 0) - ry,
        width: rx * 2,
        height: ry * 2,
      };
      break;
    }
    case "circle": {
      const r = el.r ?? 0;
      box = {
        x: (el.cx ?? 0) - r,
        y: (el.cy ?? 0) - r,
        width: r * 2,
        height: r * 2,
      };
      break;
    }
    case "line": {
      const x1 = el.x1 ?? 0;
      const y1 = el.y1 ?? 0;
      const x2 = el.x2 ?? 0;
      const y2 = el.y2 ?? 0;
      const minX = Math.min(x1, x2);
      const minY = Math.min(y1, y2);
      box = {
        x: minX,
        y: minY,
        width: Math.abs(x2 - x1),
        height: Math.abs(y2 - y1),
      };
      break;
    }
    case "polygon":
    case "star":
    case "polyline": {
      const pts = el.points || [];
      if (pts.length === 0) {
        box = { x: 0, y: 0, width: 0, height: 0 };
      } else {
        let minX = Infinity,
          minY = Infinity,
          maxX = -Infinity,
          maxY = -Infinity;
        for (const p of pts) {
          if (p.x < minX) minX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.x > maxX) maxX = p.x;
          if (p.y > maxY) maxY = p.y;
        }
        box = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
      }
      break;
    }
    case "path": {
      const cmds = parseSvgPathData(el.d);
      /** @type {number[]} */
      const xs = [];
      /** @type {number[]} */
      const ys = [];
      for (const c of cmds) {
        if (c.cmd === "M" || c.cmd === "L") {
          xs.push(c.values[0]);
          ys.push(c.values[1]);
        } else if (c.cmd === "H") {
          xs.push(c.values[0]);
        } else if (c.cmd === "V") {
          ys.push(c.values[0]);
        } else if (c.cmd === "C") {
          xs.push(c.values[0], c.values[2], c.values[4]);
          ys.push(c.values[1], c.values[3], c.values[5]);
        } else if (c.cmd === "Q") {
          xs.push(c.values[0], c.values[2]);
          ys.push(c.values[1], c.values[3]);
        }
      }
      if (xs.length === 0 || ys.length === 0) {
        box = { x: 0, y: 0, width: 0, height: 0 };
      } else {
        const minX = Math.min(...xs);
        const minY = Math.min(...ys);
        box = {
          x: minX,
          y: minY,
          width: Math.max(...xs) - minX,
          height: Math.max(...ys) - minY,
        };
      }
      break;
    }
    case "text": {
      const size = el.fontSize || 24;
      const w = Math.max(size, (el.text || "").length * size * 0.58);
      let x = el.x ?? 0;
      if (el.textAnchor === "middle") x -= w / 2;
      else if (el.textAnchor === "end") x -= w;
      box = { x, y: (el.y ?? 0) - size * 0.85, width: w, height: size * 1.15 };
      break;
    }
    case "group": {
      box = computeSelectionBBox(el.children || []);
      break;
    }
    default:
      box = { x: 0, y: 0, width: 0, height: 0 };
  }

  return {
    x: roundNum(box.x + tx),
    y: roundNum(box.y + ty),
    width: roundNum(box.width),
    height: roundNum(box.height),
  };
}
