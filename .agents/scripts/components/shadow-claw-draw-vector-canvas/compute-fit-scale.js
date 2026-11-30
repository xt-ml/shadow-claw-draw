/**
 * .agents/scripts/components/shadow-claw-draw-vector-canvas/compute-fit-scale.js
 */

/**
 * Computes the uniform scale factor needed to fit a vector artboard inside a viewport.
 * @param {{
 *   stageWidth?: number,
 *   stageHeight?: number,
 *   docWidth?: number,
 *   docHeight?: number,
 *   padding?: number,
 * }} [params]
 * @returns {number}
 */
export function computeFitScale({
  stageWidth = 800,
  stageHeight = 600,
  docWidth = 1024,
  docHeight = 768,
  padding = 24,
} = {}) {
  const availW = Math.max(40, Number(stageWidth || 0) - padding);
  const availH = Math.max(40, Number(stageHeight || 0) - padding);
  const wRatio = availW / Math.max(1, docWidth);
  const hRatio = availH / Math.max(1, docHeight);
  const scale = Math.min(wRatio, hRatio, 1);
  return Math.max(0.1, Math.round(scale * 1000) / 1000);
}
