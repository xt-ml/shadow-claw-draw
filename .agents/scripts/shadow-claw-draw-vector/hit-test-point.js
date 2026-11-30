/**
 * .agents/scripts/shadow-claw-draw-vector/hit-test-point.js
 */

/** @import { VectorElement } from "../types.js" */

import { computeElementBBox } from "./compute-element-bbox.js";

/**
 * Tests whether a coordinate `(px, py)` falls inside an unlocked visible element's padded bounding box.
 * @param {VectorElement | null | undefined} el
 * @param {number} px
 * @param {number} py
 * @param {number} [padding=4]
 * @returns {boolean}
 */
export function hitTestPoint(el, px, py, padding = 4) {
  if (!el || el.visible === false || el.locked) return false;
  const b = computeElementBBox(el);
  return (
    px >= b.x - padding &&
    px <= b.x + b.width + padding &&
    py >= b.y - padding &&
    py <= b.y + b.height + padding
  );
}
