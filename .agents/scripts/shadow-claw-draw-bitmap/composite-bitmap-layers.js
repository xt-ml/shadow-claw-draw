/**
 * .agents/scripts/shadow-claw-draw-bitmap/composite-bitmap-layers.js
 */

/** @import { BitmapDocument } from "../types.js" */

import { blendPixel } from "./blend-pixel.js";

/**
 * Composites all visible bitmap layers respecting offsets, opacity, and blend modes.
 * @param {BitmapDocument} doc
 * @returns {Uint8ClampedArray}
 */
export function compositeBitmapLayers(doc) {
  const w = doc.width;
  const h = doc.height;
  const out = new Uint8ClampedArray(w * h * 4);

  for (const layer of doc.layers || []) {
    if (!layer.visible || layer.opacity <= 0) continue;
    const lw = layer.width ?? w;
    const lh = layer.height ?? h;
    const ox = layer.offsetX || 0;
    const oy = layer.offsetY || 0;
    const srcPx = layer.pixels;

    for (let ly = 0; ly < lh; ly++) {
      const dy = ly + oy;
      if (dy < 0 || dy >= h) continue;
      for (let lx = 0; lx < lw; lx++) {
        const dx = lx + ox;
        if (dx < 0 || dx >= w) continue;
        const si = (ly * lw + lx) * 4;
        if (srcPx[si + 3] === 0) continue;
        const di = (dy * w + dx) * 4;

        if (
          layer.blendMode === "normal" &&
          srcPx[si + 3] === 255 &&
          layer.opacity === 1
        ) {
          out[di] = srcPx[si];
          out[di + 1] = srcPx[si + 1];
          out[di + 2] = srcPx[si + 2];
          out[di + 3] = 255;
        } else {
          const mixed = blendPixel(
            [out[di], out[di + 1], out[di + 2], out[di + 3]],
            [srcPx[si], srcPx[si + 1], srcPx[si + 2], srcPx[si + 3]],
            layer.blendMode,
            layer.opacity,
          );
          out[di] = mixed[0];
          out[di + 1] = mixed[1];
          out[di + 2] = mixed[2];
          out[di + 3] = mixed[3];
        }
      }
    }
  }
  return out;
}
