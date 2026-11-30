/**
 * .agents/scripts/shadow-claw-draw-vector/compute-selection-bbox.js
 */

/** @import { BBox, VectorElement } from "../types.js" */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";
import { computeElementBBox } from "./compute-element-bbox.js";

/**
 * Computes the combined bounding box across a list of vector elements.
 * @param {VectorElement[]} elements
 * @returns {BBox}
 */
export function computeSelectionBBox(elements) {
  if (!Array.isArray(elements) || elements.length === 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const el of elements) {
    const b = computeElementBBox(el);
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.x + b.width > maxX) maxX = b.x + b.width;
    if (b.y + b.height > maxY) maxY = b.y + b.height;
  }
  if (!Number.isFinite(minX)) return { x: 0, y: 0, width: 0, height: 0 };
  return {
    x: roundNum(minX),
    y: roundNum(minY),
    width: roundNum(maxX - minX),
    height: roundNum(maxY - minY),
  };
}
