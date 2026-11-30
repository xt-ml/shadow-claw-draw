/**
 * .agents/scripts/shadow-claw-draw-vector/find-all-elements.js
 */

/** @import { VectorDocument, VectorElement } from "../types.js" */

/**
 * Returns a flat array of top-level elements across all document layers.
 * @param {VectorDocument} doc
 * @returns {VectorElement[]}
 */
export function findAllElements(doc) {
  /** @type {VectorElement[]} */
  const all = [];
  for (const layer of doc.layers || []) {
    for (const item of layer.items || []) {
      all.push(item);
    }
  }
  return all;
}
