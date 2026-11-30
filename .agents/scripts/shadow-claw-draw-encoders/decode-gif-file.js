/**
 * .agents/scripts/shadow-claw-draw-encoders/decode-gif-file.js
 */

/** @import { DecodedGif } from "../types.js" */

import { decodeGif } from "../shadow-claw-draw-gif-codec/decode-gif.js";

/**
 * Decodes raw GIF bytes (`Uint8Array` or `ArrayBuffer`) into animation frames.
 * @param {Uint8Array | ArrayBuffer} arrayBuffer
 * @returns {DecodedGif}
 */
export function decodeGifFile(arrayBuffer) {
  return decodeGif(arrayBuffer);
}
