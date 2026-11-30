/**
 * .agents/scripts/components/shadow-claw-draw-bitmap-canvas/compute-brush-cursor-radius.js
 */

/**
 * Computes screen-space brush cursor overlay radius in CSS pixels.
 * @param {{ brushSize?: number, zoom?: number }} [params]
 * @returns {number}
 */
export function computeBrushCursorRadius({ brushSize = 12, zoom = 1 } = {}) {
  return Math.max(1, (brushSize * zoom) / 2);
}
