/**
 * .agents/scripts/shadow-claw-draw-bitmap/flip-pixels-vertical.js
 */

/**
 * Flips an RGBA pixel buffer vertically across rows.
 * @param {Uint8ClampedArray} pixels
 * @param {number} width
 * @param {number} height
 * @returns {Uint8ClampedArray}
 */
export function flipPixelsVertical(pixels, width, height) {
  const out = new Uint8ClampedArray(width * height * 4);
  const rowLen = width * 4;
  for (let y = 0; y < height; y++) {
    const srcRow = y * rowLen;
    const dstRow = (height - 1 - y) * rowLen;
    out.set(pixels.subarray(srcRow, srcRow + rowLen), dstRow);
  }
  return out;
}
