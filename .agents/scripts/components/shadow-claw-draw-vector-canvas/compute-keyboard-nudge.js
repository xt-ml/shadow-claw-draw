/**
 * .agents/scripts/components/shadow-claw-draw-vector-canvas/compute-keyboard-nudge.js
 */

/** @import { KeyboardNudgeDelta } from "../types.js" */

/**
 * Computes arrow-key nudge delta (`1px` or `10px` with Shift), or `null` for non-arrow keys.
 * @param {string} key
 * @param {boolean} [shiftKey]
 * @returns {KeyboardNudgeDelta | null}
 */
export function computeKeyboardNudge(key, shiftKey = false) {
  const step = shiftKey ? 10 : 1;
  switch (key) {
    case "ArrowLeft":
      return { dx: -step, dy: 0 };
    case "ArrowRight":
      return { dx: step, dy: 0 };
    case "ArrowUp":
      return { dx: 0, dy: -step };
    case "ArrowDown":
      return { dx: 0, dy: step };
    default:
      return null;
  }
}
