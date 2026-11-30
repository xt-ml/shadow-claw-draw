/**
 * .agents/scripts/shadow-claw-draw-bitmap/extract-selection-pixels.js
 */

/** @import { BitmapDocument, BitmapSelection } from "../types.js" */

import { compositeBitmapLayers } from "./composite-bitmap-layers.js";
import { clampSelectionToDoc } from "./clamp-selection-to-doc.js";
import { isDocPointSelected } from "./is-doc-point-selected.js";
import { findBitmapLayer } from "./find-bitmap-layer.js";

/**
 * Extracts pixels within the active selection (or entire canvas) from a layer or merged composite.
 * @param {BitmapDocument} doc
 * @param {string | null | undefined} [layerId]
 * @param {{ merged?: boolean, rect?: Partial<BitmapSelection> | null }} [options]
 * @returns {{ width: number, height: number, sourceX: number, sourceY: number, pixels: Uint8ClampedArray, sourceLayerName: string }}
 */
export function extractSelectionPixels(
  doc,
  layerId,
  { merged = false, rect = null } = {},
) {
  const sel = rect
    ? clampSelectionToDoc(rect, doc.width, doc.height)
    : doc.selection
      ? clampSelectionToDoc(doc.selection, doc.width, doc.height)
      : null;

  const box =
    sel && !sel.inverted
      ? sel
      : { x: 0, y: 0, width: doc.width, height: doc.height };

  const boxX = box.x;
  const boxY = box.y;
  const boxW = Math.max(1, box.width);
  const boxH = Math.max(1, box.height);
  const out = new Uint8ClampedArray(boxW * boxH * 4);

  let srcPixels;
  let srcW;
  let srcH;
  let srcOx = 0;
  let srcOy = 0;
  let sourceLayerName = "Visible";

  if (merged) {
    srcPixels = compositeBitmapLayers(doc);
    srcW = doc.width;
    srcH = doc.height;
  } else {
    const layer = findBitmapLayer(doc, layerId);
    srcPixels = layer.pixels;
    srcW = layer.width;
    srcH = layer.height;
    srcOx = layer.offsetX || 0;
    srcOy = layer.offsetY || 0;
    sourceLayerName = layer.name || "Layer";
  }

  for (let dy = 0; dy < boxH; dy++) {
    const docY = boxY + dy;
    const sy = docY - srcOy;
    if (sy < 0 || sy >= srcH) continue;
    for (let dx = 0; dx < boxW; dx++) {
      const docX = boxX + dx;
      if (sel && !isDocPointSelected(docX, docY, sel)) continue;
      const sx = docX - srcOx;
      if (sx < 0 || sx >= srcW) continue;
      const si = (sy * srcW + sx) * 4;
      const di = (dy * boxW + dx) * 4;
      out[di] = srcPixels[si];
      out[di + 1] = srcPixels[si + 1];
      out[di + 2] = srcPixels[si + 2];
      out[di + 3] = srcPixels[si + 3];
    }
  }

  return {
    width: boxW,
    height: boxH,
    sourceX: boxX,
    sourceY: boxY,
    pixels: out,
    sourceLayerName,
  };
}
