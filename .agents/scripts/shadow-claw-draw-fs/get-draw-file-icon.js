/**
 * .agents/scripts/shadow-claw-draw-fs/get-draw-file-icon.js
 */

import { classifyDrawFile } from "./classify-draw-file.js";

/**
 * Returns a visual icon emoji for a classified ShadowClaw Draw file.
 * @param {string} filename
 * @returns {string}
 */
export function getDrawFileIcon(filename) {
  const { format, isBitmap } = classifyDrawFile(filename);
  if (format === "svg") return "✒️";
  if (format === "scdraw-anim-json" || format === "gif" || format === "apng") {
    return "🎞️";
  }
  if (format === "webm" || format === "mp4") return "🎬";
  if (format === "scdraw-json") return "📐";
  if (isBitmap) return "🖼️";
  return "📁";
}
