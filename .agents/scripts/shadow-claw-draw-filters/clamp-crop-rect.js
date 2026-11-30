/**
 * .agents/scripts/shadow-claw-draw-filters/clamp-crop-rect.js
 */

/** @import { ClampedCropRect, FittedRect, LastDrawRect } from "../types.js" */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";

/**
 * Maps a canvas-space crop selection into clamped source pixel coordinates.
 * @param {FittedRect | null | undefined} selRect
 * @param {LastDrawRect | null | undefined} lastDraw
 * @param {number} imgW
 * @param {number} imgH
 * @returns {ClampedCropRect}
 */
export function clampCropRect(selRect, lastDraw, imgW, imgH) {
  if (!selRect || !lastDraw || !lastDraw.drawWidth || !lastDraw.drawHeight) {
    return { sx: 0, sy: 0, sw: imgW, sh: imgH, outW: imgW, outH: imgH };
  }
  const scaleX = imgW / lastDraw.drawWidth;
  const scaleY = imgH / lastDraw.drawHeight;

  let sx = (selRect.x - lastDraw.offsetX) * scaleX;
  let sy = (selRect.y - lastDraw.offsetY) * scaleY;
  let sw = selRect.w * scaleX;
  let sh = selRect.h * scaleY;

  sx = clamp(sx, 0, Math.max(0, imgW - 1));
  sy = clamp(sy, 0, Math.max(0, imgH - 1));
  sw = clamp(sw, 1, imgW - sx);
  sh = clamp(sh, 1, imgH - sy);

  return {
    sx: Math.round(sx),
    sy: Math.round(sy),
    sw: Math.max(1, Math.round(sw)),
    sh: Math.max(1, Math.round(sh)),
    outW: Math.max(1, Math.round(selRect.w)),
    outH: Math.max(1, Math.round(selRect.h)),
  };
}
