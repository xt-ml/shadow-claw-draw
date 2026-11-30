/**
 * .agents/scripts/shadow-claw-draw-animation/clone-animation-document.js
 */

/** @import { AnimationDocument } from "../types.js" */

import { cloneFrameDoc } from "./clone-frame-doc.js";

/**
 * Clones an `AnimationDocument`, preserving structural pixel sharing by default.
 * @param {AnimationDocument} doc
 * @param {{ sharePixels?: boolean }} [options]
 * @returns {AnimationDocument}
 */
export function cloneAnimationDocument(doc, { sharePixels = true } = {}) {
  return {
    ...doc,
    onionSkin: { ...(doc.onionSkin || {}) },
    exportSettings: { ...(doc.exportSettings || {}) },
    frames: (doc.frames || []).map((f) => ({
      ...f,
      doc: cloneFrameDoc(f.doc, doc.mode, { deepCopyPixels: !sharePixels }),
    })),
  };
}
