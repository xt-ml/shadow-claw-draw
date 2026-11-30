/**
 * .agents/scripts/shadow-claw-draw-encoders/quality-to-crf.js
 */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";

/**
 * Maps a `1..100` visual quality setting to an FFmpeg CRF value for MP4 (`x264`) or WebM (`vpx`).
 * @param {number} [quality=85]
 * @param {"mp4" | "webm" | string} [format="mp4"]
 * @returns {number}
 */
export function qualityToCrf(quality = 85, format = "mp4") {
  const q = clamp(Math.round(quality ?? 85), 1, 100);
  if (format === "webm") {
    return Math.round(42 - ((q - 1) / 99) * 28);
  }
  return Math.round(35 - ((q - 1) / 99) * 19);
}
