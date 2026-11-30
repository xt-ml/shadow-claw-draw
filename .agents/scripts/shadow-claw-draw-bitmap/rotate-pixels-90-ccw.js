/**
 * .agents/scripts/shadow-claw-draw-bitmap/rotate-pixels-90-ccw.js
 */

/**
 * Rotates an RGBA pixel buffer 90 degrees counter-clockwise.
 * @param {Uint8ClampedArray} pixels
 * @param {number} width
 * @param {number} height
 * @returns {{ width: number, height: number, pixels: Uint8ClampedArray }}
 */
export function rotatePixels90CCW(pixels, width, height) {
  const outW = height;
  const outH = width;
  const out = new Uint8ClampedArray(outW * outH * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const si = (y * width + x) * 4;
      const nx = y;
      const ny = width - 1 - x;
      const di = (ny * outW + nx) * 4;
      out[di] = pixels[si];
      out[di + 1] = pixels[si + 1];
      out[di + 2] = pixels[si + 2];
      out[di + 3] = pixels[si + 3];
    }
  }
  return { width: outW, height: outH, pixels: out };
}
