/**
 * .agents/scripts/shadow-claw-draw-apng-codec/parse-png-chunks.js
 */

/** @import { PngChunk } from "../types.js" */

import { PNG_SIG } from "./constants.js";
import { readU32BE } from "./read-u32-be.js";

/**
 * Parses raw PNG/APNG bytes into an ordered array of `{ type, data }` chunks.
 * @param {Uint8Array | ArrayBuffer} bytes
 * @returns {PngChunk[]}
 */
export function parsePngChunks(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (u8.length < 8) throw new Error("Invalid PNG data: file too short.");
  for (let i = 0; i < 8; i++) {
    if (u8[i] !== PNG_SIG[i]) {
      throw new Error("Invalid PNG signature.");
    }
  }
  /** @type {PngChunk[]} */
  const chunks = [];
  let pos = 8;
  while (pos + 12 <= u8.length) {
    const length = readU32BE(u8, pos);
    const type = String.fromCharCode(
      u8[pos + 4],
      u8[pos + 5],
      u8[pos + 6],
      u8[pos + 7],
    );
    const dataStart = pos + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > u8.length) break;
    chunks.push({ type, data: u8.subarray(dataStart, dataEnd) });
    pos = dataEnd + 4;
    if (type === "IEND") break;
  }
  return chunks;
}
