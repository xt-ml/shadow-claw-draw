/**
 * .agents/scripts/shadow-claw-draw-vector/nodes-to-path-data.js
 */

/** @import { BezierNode } from "../types.js" */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";

/**
 * Convert editable bezier nodes to SVG `d` string.
 * @param {BezierNode[]} nodes
 * @param {boolean} [closed=false]
 * @returns {string}
 */
export function nodesToPathData(nodes, closed = false) {
  if (!Array.isArray(nodes) || nodes.length === 0) return "";
  const parts = [`M ${roundNum(nodes[0].x)} ${roundNum(nodes[0].y)}`];

  for (let i = 1; i < nodes.length; i++) {
    const prev = nodes[i - 1];
    const curr = nodes[i];
    if (prev.handleOut || curr.handleIn) {
      const c1 = prev.handleOut || { x: prev.x, y: prev.y };
      const c2 = curr.handleIn || { x: curr.x, y: curr.y };
      parts.push(
        `C ${roundNum(c1.x)} ${roundNum(c1.y)} ${roundNum(c2.x)} ${roundNum(c2.y)} ${roundNum(curr.x)} ${roundNum(curr.y)}`,
      );
    } else {
      parts.push(`L ${roundNum(curr.x)} ${roundNum(curr.y)}`);
    }
  }

  if (closed && nodes.length > 1) {
    const last = nodes[nodes.length - 1];
    const first = nodes[0];
    if (last.handleOut || first.handleIn) {
      const c1 = last.handleOut || { x: last.x, y: last.y };
      const c2 = first.handleIn || { x: first.x, y: first.y };
      parts.push(
        `C ${roundNum(c1.x)} ${roundNum(c1.y)} ${roundNum(c2.x)} ${roundNum(c2.y)} ${roundNum(first.x)} ${roundNum(first.y)}`,
      );
    }
    parts.push("Z");
  }

  return parts.join(" ");
}
