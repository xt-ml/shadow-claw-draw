/**
 * .agents/scripts/shadow-claw-draw-encoders/encode-animation-to-apng.js
 */

/** @import { EncodeAnimationResult, EncodeProgressCallback } from "../types.js" */

import { encodeApngFromPngFrames } from "../shadow-claw-draw-apng-codec/encode-apng-from-png-frames.js";

/**
 * Muxes encoded PNG frames into a lossless animated APNG artifact.
 * @param {Array<Uint8Array | ArrayBuffer>} pngFrames
 * @param {{ delaysMs?: number[], loopCount?: number, onProgress?: EncodeProgressCallback }} [options]
 * @returns {Promise<EncodeAnimationResult>}
 */
export async function encodeAnimationToApng(
  pngFrames,
  { delaysMs = [], loopCount = 0, onProgress } = {},
) {
  onProgress?.(0.3, "Muxing APNG chunks...");
  const bytes = encodeApngFromPngFrames(pngFrames, { delaysMs, loopCount });
  onProgress?.(1, "Complete");
  return {
    bytes,
    mimeType: "image/apng",
    extension: "apng",
    engineUsed: "native-apng",
  };
}
