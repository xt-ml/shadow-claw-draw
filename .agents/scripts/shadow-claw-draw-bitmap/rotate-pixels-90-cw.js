/**
 * .agents/scripts/shadow-claw-draw-bitmap/rotate-pixels-90-cw.js
 */

/**
 * Rotates an RGBA pixel buffer 90 degrees clockwise.
 * @param {Uint8ClampedArray} pixels
 * @param {number} width
 * @param {number} height
 * @returns {{ width: number, height: number, pixels: Uint8ClampedArray }}
 */
export function rotatePixels90CW(pixels, width, height) {
  const outW = height;
  const outH = width;
  const out = new Uint8ClampedArray(outW * outH * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const si = (y * width + x) * 4;
      const nx = height - 1 - y;
      const ny = x;
      const di = (ny * outW + nx) * 4;
      out[di] = pixels[si];
      out[di + 1] = pixels[si + 1];
      out[di + 2] = pixels[si + 2];
      out[di + 3] = pixels[si + 3];
    }
  }
  return { width: outW, height: outH, pixels: out };
}
