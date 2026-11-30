/**
 * .agents/scripts/shadow-claw-draw-apng-codec/read-u32-be.js
 */

/**
 * Reads an unsigned 32-bit big-endian integer from `u8` at byte offset `off`.
 * @param {Uint8Array} u8
 * @param {number} off
 * @returns {number}
 */
export function readU32BE(u8, off) {
  return (
    ((u8[off] << 24) |
      (u8[off + 1] << 16) |
      (u8[off + 2] << 8) |
      u8[off + 3]) >>>
    0
  );
}
