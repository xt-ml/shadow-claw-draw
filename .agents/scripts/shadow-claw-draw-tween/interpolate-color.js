/**
 * .agents/scripts/shadow-claw-draw-tween/interpolate-color.js
 */

import { parseHexColor } from "../shadow-claw-draw-bitmap/parse-hex-color.js";
import { rgbaToHex } from "../shadow-claw-draw-bitmap/rgba-to-hex.js";
import { lerp } from "./lerp.js";

/**
 * Linearly interpolates two hex/SVG color strings at normalized factor `t`.
 * @param {string} colorA
 * @param {string} colorB
 * @param {number} t
 * @returns {string}
 */
export function interpolateColor(colorA, colorB, t) {
  if (!colorA || colorA === "none") return t >= 0.5 ? colorB || "none" : "none";
  if (!colorB || colorB === "none") return t < 0.5 ? colorA : "none";
  if (String(colorA).startsWith("url(") || String(colorB).startsWith("url(")) {
    return t >= 0.5 ? colorB : colorA;
  }
  const a = parseHexColor(colorA);
  const b = parseHexColor(colorB);
  const r = Math.round(lerp(a.r, b.r, t));
  const g = Math.round(lerp(a.g, b.g, t));
  const bl = Math.round(lerp(a.b, b.b, t));
  return rgbaToHex(r, g, bl);
}
