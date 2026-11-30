/**
 * .agents/scripts/shadow-claw-draw-animation/clone-frame-doc.js
 */

/** @import { AnimationMode, BitmapDocument, VectorDocument } from "../types.js" */

import { deepClone } from "../shadow-claw-draw-schema/deep-clone.js";
import { cloneBitmapDocument } from "../shadow-claw-draw-bitmap/clone-bitmap-document.js";

/**
 * Clones an animation frame document, sharing pixel buffers unless `deepCopyPixels` is set.
 * @template {VectorDocument | BitmapDocument | null | undefined} T
 * @param {T} doc
 * @param {AnimationMode} mode
 * @param {{ deepCopyPixels?: boolean }} [options]
 * @returns {T}
 */
export function cloneFrameDoc(doc, mode, { deepCopyPixels = false } = {}) {
  if (!doc) return doc;
  if (mode === "bitmap") {
    const bmp = /** @type {BitmapDocument} */ (doc);
    if (deepCopyPixels) {
      return /** @type {T} */ (cloneBitmapDocument(bmp));
    }
    // Structural sharing: share untouched layer Uint8ClampedArray buffers
    return /** @type {T} */ ({
      ...bmp,
      filters: { ...(bmp.filters || {}) },
      selection: bmp.selection ? { ...bmp.selection } : null,
      layers: (bmp.layers || []).map((l) => ({ ...l })),
    });
  }
  return deepClone(doc);
}
