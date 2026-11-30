/**
 * .agents/scripts/shadow-claw-draw-bitmap/flip-pixels-horizontal.js
 */

/**
 * Flips an RGBA pixel buffer horizontally around its vertical center axis.
 * @param {Uint8ClampedArray} pixels
 * @param {number} width
 * @param {number} height
 * @returns {Uint8ClampedArray}
 */
export function flipPixelsHorizontal(pixels, width, height) {
  const out = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const si = (y * width + x) * 4;
      const di = (y * width + (width - 1 - x)) * 4;
      out[di] = pixels[si];
      out[di + 1] = pixels[si + 1];
      out[di + 2] = pixels[si + 2];
      out[di + 3] = pixels[si + 3];
    }
  }
  return out;
}
