/**
 * .agents/scripts/shadow-claw-draw-filters/compute-fitted-rect.js
 */

/** @import { FittedRect } from "../types.js" */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";

/**
 * Computes an aspect-preserving fitted rectangle within a padded canvas viewport.
 * @param {number} canvasW
 * @param {number} canvasH
 * @param {number} imgW
 * @param {number} imgH
 * @param {number} [padding=0]
 * @returns {FittedRect}
 */
export function computeFittedRect(canvasW, canvasH, imgW, imgH, padding = 0) {
  const availW = Math.max(1, canvasW - padding * 2);
  const availH = Math.max(1, canvasH - padding * 2);
  const availAsp = availW / availH;
  const imgAsp = (imgW || 1) / (imgH || 1);

  let w, h, x, y;
  if (imgAsp > availAsp) {
    w = availW;
    h = availW / imgAsp;
    x = padding;
    y = padding + (availH - h) / 2;
  } else {
    h = availH;
    w = availH * imgAsp;
    x = padding + (availW - w) / 2;
    y = padding;
  }

  return {
    x: roundNum(x),
    y: roundNum(y),
    w: roundNum(w),
    h: roundNum(h),
  };
}
