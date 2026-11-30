/**
 * .agents/scripts/shadow-claw-draw-quantize/pack-color-key.js
 */

/**
 * Packs RGB 0..255 bytes into a 24-bit integer color lookup key.
 * @param {number} r
 * @param {number} g
 * @param {number} b
 * @returns {number}
 */
export function packColorKey(r, g, b) {
  return ((r & 0xff) << 16) | ((g & 0xff) << 8) | (b & 0xff);
}
