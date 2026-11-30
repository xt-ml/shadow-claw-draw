/**
 * .agents/scripts/shadow-claw-draw-vector/parse-svg-path-data.js
 */

/** @import { SvgPathCommand } from "../types.js" */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";

/**
 * Parse an SVG path `d` attribute into normalized absolute commands
 * (`M`, `L`, `H`, `V`, `C`, `Q`, `Z`).
 * @param {string | undefined} d
 * @returns {SvgPathCommand[]}
 */
export function parseSvgPathData(d) {
  if (!d || typeof d !== "string") return [];
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g);
  if (!tokens) return [];

  /** @type {SvgPathCommand[]} */
  const commands = [];
  let i = 0;
  let cmd = "";
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;

  /** @param {string} tok */
  const isCmd = (tok) => /^[a-zA-Z]$/.test(tok);
  /** @returns {number | null} */
  const nextNum = () => {
    if (i >= tokens.length || isCmd(tokens[i])) return null;
    const n = parseFloat(tokens[i++]);
    return Number.isFinite(n) ? n : 0;
  };

  while (i < tokens.length) {
    if (isCmd(tokens[i])) {
      cmd = tokens[i++];
    } else if (!cmd) {
      i++;
      continue;
    }

    const upper = cmd.toUpperCase();
    const isRel = cmd !== upper;

    if (upper === "Z") {
      commands.push({ cmd: "Z", values: [] });
      cx = sx;
      cy = sy;
      cmd = "";
      continue;
    }

    if (upper === "M") {
      const x = nextNum();
      const y = nextNum();
      if (x === null || y === null) break;
      cx = isRel ? cx + x : x;
      cy = isRel ? cy + y : y;
      sx = cx;
      sy = cy;
      commands.push({ cmd: "M", values: [roundNum(cx), roundNum(cy)] });
      cmd = isRel ? "l" : "L";
      continue;
    }

    if (upper === "L") {
      const x = nextNum();
      const y = nextNum();
      if (x === null || y === null) break;
      cx = isRel ? cx + x : x;
      cy = isRel ? cy + y : y;
      commands.push({ cmd: "L", values: [roundNum(cx), roundNum(cy)] });
      continue;
    }

    if (upper === "H") {
      const x = nextNum();
      if (x === null) break;
      cx = isRel ? cx + x : x;
      commands.push({ cmd: "H", values: [roundNum(cx)] });
      continue;
    }

    if (upper === "V") {
      const y = nextNum();
      if (y === null) break;
      cy = isRel ? cy + y : y;
      commands.push({ cmd: "V", values: [roundNum(cy)] });
      continue;
    }

    if (upper === "C") {
      const x1 = nextNum();
      const y1 = nextNum();
      const x2 = nextNum();
      const y2 = nextNum();
      const x = nextNum();
      const y = nextNum();
      if (
        x1 === null ||
        y1 === null ||
        x2 === null ||
        y2 === null ||
        x === null ||
        y === null
      ) {
        break;
      }
      const ax1 = isRel ? cx + x1 : x1;
      const ay1 = isRel ? cy + y1 : y1;
      const ax2 = isRel ? cx + x2 : x2;
      const ay2 = isRel ? cy + y2 : y2;
      const ax = isRel ? cx + x : x;
      const ay = isRel ? cy + y : y;
      cx = ax;
      cy = ay;
      commands.push({
        cmd: "C",
        values: [
          roundNum(ax1),
          roundNum(ay1),
          roundNum(ax2),
          roundNum(ay2),
          roundNum(ax),
          roundNum(ay),
        ],
      });
      continue;
    }

    if (upper === "S") {
      const x2 = nextNum();
      const y2 = nextNum();
      const x = nextNum();
      const y = nextNum();
      if (x2 === null || y2 === null || x === null || y === null) break;
      const prev = commands.at(-1);
      let ax1 = cx;
      let ay1 = cy;
      if (prev && prev.cmd === "C") {
        ax1 = 2 * cx - prev.values[2];
        ay1 = 2 * cy - prev.values[3];
      }
      const ax2 = isRel ? cx + x2 : x2;
      const ay2 = isRel ? cy + y2 : y2;
      const ax = isRel ? cx + x : x;
      const ay = isRel ? cy + y : y;
      cx = ax;
      cy = ay;
      commands.push({
        cmd: "C",
        values: [
          roundNum(ax1),
          roundNum(ay1),
          roundNum(ax2),
          roundNum(ay2),
          roundNum(ax),
          roundNum(ay),
        ],
      });
      continue;
    }

    if (upper === "Q") {
      const x1 = nextNum();
      const y1 = nextNum();
      const x = nextNum();
      const y = nextNum();
      if (x1 === null || y1 === null || x === null || y === null) break;
      const ax1 = isRel ? cx + x1 : x1;
      const ay1 = isRel ? cy + y1 : y1;
      const ax = isRel ? cx + x : x;
      const ay = isRel ? cy + y : y;
      cx = ax;
      cy = ay;
      commands.push({
        cmd: "Q",
        values: [roundNum(ax1), roundNum(ay1), roundNum(ax), roundNum(ay)],
      });
      continue;
    }

    // Fallback for unsupported/extra tokens (e.g. T or A)
    const fallbackNum = nextNum();
    if (fallbackNum === null) break;
  }

  return commands;
}
