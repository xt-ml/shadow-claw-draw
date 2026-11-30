/**
 * .agents/scripts/components/shadow-claw-draw-vector-canvas/compute-marquee-selection.js
 */

/** @import { VectorElement } from "../../types.js" */
/** @import { MarqueeSelectionRect } from "../types.js" */

import { computeElementBBox } from "../../shadow-claw-draw-vector/compute-element-bbox.js";

/**
 * Returns IDs of visible, unlocked vector elements intersecting `marqueeRect`.
 * @param {VectorElement[]} elements
 * @param {MarqueeSelectionRect | null | undefined} marqueeRect
 * @returns {string[]}
 */
export function computeMarqueeSelection(elements, marqueeRect) {
  if (!Array.isArray(elements) || !marqueeRect) return [];
  const mx = marqueeRect.x;
  const my = marqueeRect.y;
  const mx2 = mx + marqueeRect.width;
  const my2 = my + marqueeRect.height;
  /** @type {string[]} */
  const hits = [];
  for (const el of elements) {
    if (!el || el.visible === false || el.locked) continue;
    const b = computeElementBBox(el);
    const overlaps =
      b.x <= mx2 && b.x + b.width >= mx && b.y <= my2 && b.y + b.height >= my;
    if (overlaps) hits.push(el.id);
  }
  return hits;
}
