/**
 * .agents/scripts/shadow-claw-draw-vector/translate-element.js
 */

/** @import { VectorElement } from "../types.js" */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";
import { parseSvgPathData } from "./parse-svg-path-data.js";
import { formatSvgPathData } from "./format-svg-path-data.js";
import { nodesToPathData } from "./nodes-to-path-data.js";

/**
 * Translates an element's geometry in-place by `(dx, dy)`.
 * @param {VectorElement} el
 * @param {number} dx
 * @param {number} dy
 * @returns {VectorElement}
 */
export function translateElement(el, dx, dy) {
  if (!dx && !dy) return el;
  if (el.type === "rect" || el.type === "text" || el.type === "image") {
    el.x = roundNum((el.x ?? 0) + dx);
    el.y = roundNum((el.y ?? 0) + dy);
  } else if (el.type === "ellipse" || el.type === "circle") {
    el.cx = roundNum((el.cx ?? 0) + dx);
    el.cy = roundNum((el.cy ?? 0) + dy);
  } else if (el.type === "line") {
    el.x1 = roundNum((el.x1 ?? 0) + dx);
    el.y1 = roundNum((el.y1 ?? 0) + dy);
    el.x2 = roundNum((el.x2 ?? 0) + dx);
    el.y2 = roundNum((el.y2 ?? 0) + dy);
  } else if (
    el.type === "polygon" ||
    el.type === "star" ||
    el.type === "polyline"
  ) {
    if (typeof el.cx === "number") el.cx = roundNum(el.cx + dx);
    if (typeof el.cy === "number") el.cy = roundNum(el.cy + dy);
    el.points = (el.points || []).map((p) => ({
      x: roundNum(p.x + dx),
      y: roundNum(p.y + dy),
    }));
  } else if (el.type === "path") {
    if (Array.isArray(el.nodes) && el.nodes.length > 0) {
      el.nodes = el.nodes.map((n) => ({
        ...n,
        x: roundNum(n.x + dx),
        y: roundNum(n.y + dy),
        handleIn: n.handleIn
          ? { x: roundNum(n.handleIn.x + dx), y: roundNum(n.handleIn.y + dy) }
          : null,
        handleOut: n.handleOut
          ? { x: roundNum(n.handleOut.x + dx), y: roundNum(n.handleOut.y + dy) }
          : null,
      }));
      el.d = nodesToPathData(el.nodes, Boolean(el.closed));
    } else {
      const cmds = parseSvgPathData(el.d).map((c) => {
        if (c.cmd === "M" || c.cmd === "L") {
          return { cmd: c.cmd, values: [c.values[0] + dx, c.values[1] + dy] };
        }
        if (c.cmd === "H") return { cmd: "H", values: [c.values[0] + dx] };
        if (c.cmd === "V") return { cmd: "V", values: [c.values[0] + dy] };
        if (c.cmd === "C") {
          return {
            cmd: "C",
            values: [
              c.values[0] + dx,
              c.values[1] + dy,
              c.values[2] + dx,
              c.values[3] + dy,
              c.values[4] + dx,
              c.values[5] + dy,
            ],
          };
        }
        if (c.cmd === "Q") {
          return {
            cmd: "Q",
            values: [
              c.values[0] + dx,
              c.values[1] + dy,
              c.values[2] + dx,
              c.values[3] + dy,
            ],
          };
        }
        return c;
      });
      el.d = formatSvgPathData(cmds);
    }
  } else if (el.type === "group") {
    el.children = (el.children || []).map((c) => translateElement(c, dx, dy));
  }
  return el;
}
