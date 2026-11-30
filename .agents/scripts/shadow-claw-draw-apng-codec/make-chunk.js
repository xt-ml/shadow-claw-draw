/**
 * .agents/scripts/shadow-claw-draw-apng-codec/make-chunk.js
 */

import { crc32 } from "./crc32.js";

/**
 * Builds a complete PNG/APNG chunk with 4-byte length, 4-char type, payload, and CRC32.
 * @param {string} type
 * @param {Uint8Array} data
 * @returns {Uint8Array}
 */
export function makeChunk(type, data) {
  const chunk = new Uint8Array(12 + data.length);
  const dv = new DataView(chunk.buffer);
  dv.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) chunk[4 + i] = type.charCodeAt(i);
  chunk.set(data, 8);
  const crc = crc32(chunk.subarray(4, 8 + data.length));
  dv.setUint32(8 + data.length, crc, false);
  return chunk;
}
