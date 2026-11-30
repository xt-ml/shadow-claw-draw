/**
 * .agents/scripts/shadow-claw-draw-bitmap/ensure-layer-covers-doc-rect.js
 */

/** @import { BitmapLayer, Rect2D } from "../types.js" */

import { MAX_CANVAS_SIZE } from "../shadow-claw-draw-schema/constants.js";

/**
 * Keeps a 1D layer span within `MAX_CANVAS_SIZE` while covering `[reqStart, reqEnd]`.
 * @param {number} reqStart
 * @param {number} reqEnd
 * @param {number} unionStart
 * @param {number} unionEnd
 * @returns {[number, number]}
 */
function fitSpanWithinMax(reqStart, reqEnd, unionStart, unionEnd) {
  let start = unionStart;
  let end = unionEnd;
  if (end - start <= MAX_CANVAS_SIZE) return [start, end];
  const rStart = Math.min(reqStart, unionEnd);
  const rEnd = Math.max(rStart + 1, reqEnd);
  if (rEnd - rStart >= MAX_CANVAS_SIZE) {
    return [rStart, rStart + MAX_CANVAS_SIZE];
  }
  if (end - rStart > MAX_CANVAS_SIZE) {
    start = Math.min(start, rStart);
    end = Math.min(end, start + MAX_CANVAS_SIZE);
    if (end < rEnd) {
      end = rEnd;
      start = end - MAX_CANVAS_SIZE;
    }
  } else {
    start = end - MAX_CANVAS_SIZE;
  }
  return [start, end];
}

/**
 * Expands a bitmap layer's pixel buffer in-place if needed to cover `rect` in document space.
 * @param {BitmapLayer | null | undefined} layer
 * @param {Rect2D | null | undefined} rect
 * @returns {boolean} True when the layer dimensions changed.
 */
export function ensureLayerCoversDocRect(layer, rect) {
  if (!layer || !rect || rect.width <= 0 || rect.height <= 0) return false;
  const curX0 = layer.offsetX || 0;
  const curY0 = layer.offsetY || 0;
  const curX1 = curX0 + layer.width;
  const curY1 = curY0 + layer.height;

  const reqX0 = Math.floor(rect.x);
  const reqY0 = Math.floor(rect.y);
  const reqX1 = Math.max(reqX0 + 1, Math.ceil(rect.x + rect.width));
  const reqY1 = Math.max(reqY0 + 1, Math.ceil(rect.y + rect.height));

  if (reqX0 >= curX0 && reqY0 >= curY0 && reqX1 <= curX1 && reqY1 <= curY1) {
    return false;
  }

  const [newX0, newX1] = fitSpanWithinMax(
    reqX0,
    reqX1,
    Math.min(curX0, reqX0),
    Math.max(curX1, reqX1),
  );
  const [newY0, newY1] = fitSpanWithinMax(
    reqY0,
    reqY1,
    Math.min(curY0, reqY0),
    Math.max(curY1, reqY1),
  );

  const newW = Math.max(1, newX1 - newX0);
  const newH = Math.max(1, newY1 - newY0);
  const nextPixels = new Uint8ClampedArray(newW * newH * 4);

  const copyX0 = Math.max(curX0, newX0);
  const copyX1 = Math.min(curX1, newX1);
  const copyY0 = Math.max(curY0, newY0);
  const copyY1 = Math.min(curY1, newY1);
  const copyW = Math.max(0, copyX1 - copyX0);

  if (copyW > 0 && copyY1 > copyY0) {
    for (let dy = copyY0; dy < copyY1; dy++) {
      const sy = dy - curY0;
      const ny = dy - newY0;
      const sx = copyX0 - curX0;
      const nx = copyX0 - newX0;
      const srcStart = (sy * layer.width + sx) * 4;
      const dstStart = (ny * newW + nx) * 4;
      nextPixels.set(
        layer.pixels.subarray(srcStart, srcStart + copyW * 4),
        dstStart,
      );
    }
  }

  layer.offsetX = newX0;
  layer.offsetY = newY0;
  layer.width = newW;
  layer.height = newH;
  layer.pixels = nextPixels;
  return true;
}
