/**
 * .agents/scripts/shadow-claw-draw-gif-optimize/unoptimize-animation-frames.js
 */

/** @import { DecodedGifFrame, GifFrameInput } from "../types.js" */

/**
 * Unoptimize / coalesce sub-frame GIF animation frames into full-canvas RGBA frames.
 * @param {GifFrameInput[]} frames
 * @param {number} canvasWidth
 * @param {number} canvasHeight
 * @returns {DecodedGifFrame[]}
 */
export function unoptimizeAnimationFrames(frames, canvasWidth, canvasHeight) {
  if (!Array.isArray(frames) || frames.length === 0) return [];

  const canvas = new Uint8ClampedArray(canvasWidth * canvasHeight * 4);
  /** @type {DecodedGifFrame[]} */
  const result = [];

  for (const frame of frames) {
    const prevSnapshot =
      frame.disposal === "previous" ? new Uint8ClampedArray(canvas) : null;

    const left = frame.left || 0;
    const top = frame.top || 0;
    const fw = frame.width ?? canvasWidth;
    const fh = frame.height ?? canvasHeight;
    const src = frame.rgba;

    for (let y = 0; y < fh; y++) {
      const dy = top + y;
      if (dy < 0 || dy >= canvasHeight) continue;
      for (let x = 0; x < fw; x++) {
        const dx = left + x;
        if (dx < 0 || dx >= canvasWidth) continue;
        const si = (y * fw + x) * 4;
        if (src[si + 3] === 0) continue;
        const di = (dy * canvasWidth + dx) * 4;
        canvas[di] = src[si];
        canvas[di + 1] = src[si + 1];
        canvas[di + 2] = src[si + 2];
        canvas[di + 3] = src[si + 3];
      }
    }

    result.push({
      width: canvasWidth,
      height: canvasHeight,
      rgba: new Uint8ClampedArray(canvas),
      delayMs: frame.delayMs ?? 83,
      disposal: typeof frame.disposal === "string" ? frame.disposal : "combine",
    });

    if (frame.disposal === "replace") {
      for (let y = 0; y < fh; y++) {
        const dy = top + y;
        if (dy < 0 || dy >= canvasHeight) continue;
        for (let x = 0; x < fw; x++) {
          const dx = left + x;
          if (dx < 0 || dx >= canvasWidth) continue;
          const di = (dy * canvasWidth + dx) * 4;
          canvas[di] = 0;
          canvas[di + 1] = 0;
          canvas[di + 2] = 0;
          canvas[di + 3] = 0;
        }
      }
    } else if (frame.disposal === "previous" && prevSnapshot) {
      canvas.set(prevSnapshot);
    }
  }

  return result;
}
