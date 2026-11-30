/**
 * .agents/scripts/shadow-claw-draw-bitmap/parse-hex-color.js
 */

/** @import { RgbaColor } from "../types.js" */

/**
 * Parses a CSS hex color (`#rgb`, `#rrggbb`, `#rrggbbaa`) or `"transparent"` into RGBA channels.
 * @param {string | null | undefined} color
 * @returns {RgbaColor}
 */
export function parseHexColor(color) {
  if (!color || color === "transparent") {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  const hex = String(color).trim().replace(/^#/, "");
  if (hex.length === 3) {
    const r = parseInt(hex[0] + hex[0], 16);
    const g = parseInt(hex[1] + hex[1], 16);
    const b = parseInt(hex[2] + hex[2], 16);
    return { r: r || 0, g: g || 0, b: b || 0, a: 255 };
  }
  if (hex.length === 6 || hex.length === 8) {
    const r = parseInt(hex.slice(0, 2), 16) || 0;
    const g = parseInt(hex.slice(2, 4), 16) || 0;
    const b = parseInt(hex.slice(4, 6), 16) || 0;
    const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) : 255;
    return { r, g, b, a };
  }
  return { r: 0, g: 0, b: 0, a: 255 };
}
