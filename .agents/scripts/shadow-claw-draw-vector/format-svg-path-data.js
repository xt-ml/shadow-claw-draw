/**
 * .agents/scripts/shadow-claw-draw-vector/format-svg-path-data.js
 */

/** @import { SvgPathCommand } from "../types.js" */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";

/**
 * Format normalized path commands back into an SVG `d` string.
 * @param {SvgPathCommand[]} commands
 * @returns {string}
 */
export function formatSvgPathData(commands) {
  if (!Array.isArray(commands) || commands.length === 0) return "";
  return commands
    .map((c) => {
      if (c.cmd === "Z") return "Z";
      return `${c.cmd} ${c.values.map((v) => roundNum(v)).join(" ")}`;
    })
    .join(" ");
}
