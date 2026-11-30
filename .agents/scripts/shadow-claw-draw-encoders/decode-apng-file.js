/**
 * .agents/scripts/shadow-claw-draw-encoders/decode-apng-file.js
 */

/** @import { DecodedApng } from "../types.js" */

import { decodeApngToPngFrames } from "../shadow-claw-draw-apng-codec/decode-apng-to-png-frames.js";

/**
 * Demuxes raw APNG/PNG bytes (`Uint8Array` or `ArrayBuffer`) into PNG frame slices.
 * @param {Uint8Array | ArrayBuffer} arrayBuffer
 * @returns {DecodedApng}
 */
export function decodeApngFile(arrayBuffer) {
  return decodeApngToPngFrames(arrayBuffer);
}
