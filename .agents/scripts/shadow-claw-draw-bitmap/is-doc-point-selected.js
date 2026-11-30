/**
 * .agents/scripts/shadow-claw-draw-bitmap/is-doc-point-selected.js
 */

/** @import { BitmapSelection } from "../types.js" */

/**
 * Tests whether a document-space pixel coordinate falls inside the active (optionally inverted) selection.
 * @param {number} docX
 * @param {number} docY
 * @param {BitmapSelection | null | undefined} selection
 * @returns {boolean}
 */
export function isDocPointSelected(docX, docY, selection) {
  if (!selection || selection.width < 1 || selection.height < 1) {
    return true;
  }
  const inside =
    docX >= selection.x &&
    docX < selection.x + selection.width &&
    docY >= selection.y &&
    docY < selection.y + selection.height;
  return selection.inverted ? !inside : inside;
}
