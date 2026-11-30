/**
 * .agents/scripts/shadow-claw-draw-encoders/compute-video-bits-per-second.js
 */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";

/**
 * Computes target video bitrate in bits/sec from explicit kbps or frame geometry/quality.
 * @param {{ width?: number, height?: number, fps?: number, quality?: number, videoBitrateKbps?: number }} [options]
 * @returns {number}
 */
export function computeVideoBitsPerSecond({
  width = 512,
  height = 512,
  fps = 12,
  quality = 85,
  videoBitrateKbps = 0,
} = {}) {
  if (Number(videoBitrateKbps) > 0) {
    return clamp(
      Math.round(Number(videoBitrateKbps) * 1000),
      100_000,
      50_000_000,
    );
  }
  const q = clamp(Number(quality ?? 85), 1, 100);
  const pixelsPerSec = Math.max(1, width * height * Math.max(1, fps));
  const bpp = 0.05 + (q / 100) * 0.25;
  return clamp(Math.round(pixelsPerSec * bpp), 250_000, 20_000_000);
}
