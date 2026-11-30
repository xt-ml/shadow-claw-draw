/**
 * .agents/scripts/shadow-claw-draw-encoders/encode-animation-to-sprite-sheet.js
 */

/** @import { CanvasFactory, CanvasLike, EncodeAnimationResult, EncodeProgressCallback } from "../types.js" */

import { canvasToPngUint8Array } from "./canvas-to-png-uint8-array.js";

/**
 * Packs rendered frame canvases into a PNG sprite-sheet grid plus JSON frame atlas.
 * @param {CanvasLike[]} canvases
 * @param {{
 *   width?: number,
 *   height?: number,
 *   columns?: number,
 *   padding?: number,
 *   canvasFactory?: CanvasFactory,
 *   createCanvas?: CanvasFactory,
 *   onProgress?: EncodeProgressCallback,
 * }} [options]
 * @returns {Promise<EncodeAnimationResult>}
 */
export async function encodeAnimationToSpriteSheet(
  canvases,
  {
    width,
    height,
    columns = 0,
    padding = 0,
    canvasFactory,
    createCanvas,
    onProgress,
  } = {},
) {
  if (!Array.isArray(canvases) || canvases.length === 0) {
    throw new Error(
      "encodeAnimationToSpriteSheet requires at least one canvas.",
    );
  }
  const count = canvases.length;
  const cols =
    columns > 0
      ? Math.min(count, Math.round(columns))
      : Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  const pad = Math.max(0, Math.round(padding || 0));
  const fw = width || canvases[0].width;
  const fh = height || canvases[0].height;
  const sheetWidth = cols * fw + Math.max(0, cols - 1) * pad;
  const sheetHeight = rows * fh + Math.max(0, rows - 1) * pad;

  /** @type {CanvasFactory} */
  const makeCanvas =
    canvasFactory ||
    createCanvas ||
    ((w, h) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      return /** @type {CanvasLike} */ (/** @type {unknown} */ (c));
    });

  const sheet = makeCanvas(sheetWidth, sheetHeight);
  const ctx = sheet.getContext("2d");
  if (!ctx) {
    throw new Error("2D context unavailable for sprite sheet packing.");
  }
  /** @type {Array<{ index: number, x: number, y: number, width: number, height: number }>} */
  const framesAtlas = [];

  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = col * (fw + pad);
    const y = row * (fh + pad);
    ctx.drawImage(/** @type {CanvasImageSource} */ (canvases[i]), x, y, fw, fh);
    framesAtlas.push({ index: i, x, y, width: fw, height: fh });
    onProgress?.((i + 1) / count, "Packing sprite sheet");
  }

  const atlas = {
    sheetWidth,
    sheetHeight,
    columns: cols,
    rows,
    padding: pad,
    frames: framesAtlas,
  };
  const bytes = await canvasToPngUint8Array(sheet);
  return {
    bytes,
    atlas,
    atlasJson: JSON.stringify(atlas, null, 2),
    mimeType: "image/png",
    extension: "png",
    engineUsed: "native-spritesheet",
  };
}
