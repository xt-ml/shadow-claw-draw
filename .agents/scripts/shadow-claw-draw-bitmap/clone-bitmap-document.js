/**
 * .agents/scripts/shadow-claw-draw-bitmap/clone-bitmap-document.js
 */

/** @import { BitmapDocument } from "../types.js" */

import { cloneFilters } from "../shadow-claw-draw-filters/clone-filters.js";

/**
 * Deep-clones a `BitmapDocument` including filter state, selection, and layer pixel buffers.
 * @param {BitmapDocument} doc
 * @returns {BitmapDocument}
 */
export function cloneBitmapDocument(doc) {
  return {
    ...doc,
    filters: cloneFilters(doc.filters),
    selection: doc.selection ? { ...doc.selection } : null,
    layers: (doc.layers || []).map((l) => ({
      ...l,
      pixels: new Uint8ClampedArray(l.pixels),
    })),
  };
}
