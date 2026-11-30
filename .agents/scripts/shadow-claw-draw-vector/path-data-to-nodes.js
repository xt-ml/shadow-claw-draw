/**
 * .agents/scripts/shadow-claw-draw-vector/path-data-to-nodes.js
 */

/** @import { BezierNode } from "../types.js" */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";
import { parseSvgPathData } from "./parse-svg-path-data.js";

/**
 * Convert an SVG `d` string into editable bezier nodes + closed flag.
 * @param {string | undefined} d
 * @returns {{ nodes: BezierNode[], closed: boolean }}
 */
export function pathDataToNodes(d) {
  const cmds = parseSvgPathData(d);
  /** @type {BezierNode[]} */
  const nodes = [];
  let closed = false;
  let cx = 0;
  let cy = 0;

  for (const c of cmds) {
    if (c.cmd === "M") {
      cx = c.values[0];
      cy = c.values[1];
      nodes.push({
        x: cx,
        y: cy,
        handleIn: null,
        handleOut: null,
        mode: "cusp",
      });
    } else if (c.cmd === "L") {
      cx = c.values[0];
      cy = c.values[1];
      nodes.push({
        x: cx,
        y: cy,
        handleIn: null,
        handleOut: null,
        mode: "cusp",
      });
    } else if (c.cmd === "H") {
      cx = c.values[0];
      nodes.push({
        x: cx,
        y: cy,
        handleIn: null,
        handleOut: null,
        mode: "cusp",
      });
    } else if (c.cmd === "V") {
      cy = c.values[0];
      nodes.push({
        x: cx,
        y: cy,
        handleIn: null,
        handleOut: null,
        mode: "cusp",
      });
    } else if (c.cmd === "C") {
      const [x1, y1, x2, y2, x, y] = c.values;
      if (nodes.length > 0) {
        nodes[nodes.length - 1].handleOut = { x: x1, y: y1 };
      }
      cx = x;
      cy = y;
      nodes.push({
        x: cx,
        y: cy,
        handleIn: { x: x2, y: y2 },
        handleOut: null,
        mode: "cusp",
      });
    } else if (c.cmd === "Q") {
      const [qx, qy, x, y] = c.values;
      const prev = nodes[nodes.length - 1] || { x: cx, y: cy };
      const c1x = roundNum(prev.x + (2 / 3) * (qx - prev.x));
      const c1y = roundNum(prev.y + (2 / 3) * (qy - prev.y));
      const c2x = roundNum(x + (2 / 3) * (qx - x));
      const c2y = roundNum(y + (2 / 3) * (qy - y));
      if (nodes.length > 0) {
        nodes[nodes.length - 1].handleOut = { x: c1x, y: c1y };
      }
      cx = x;
      cy = y;
      nodes.push({
        x: cx,
        y: cy,
        handleIn: { x: c2x, y: c2y },
        handleOut: null,
        mode: "cusp",
      });
    } else if (c.cmd === "Z") {
      closed = true;
    }
  }

  return { nodes, closed };
}
