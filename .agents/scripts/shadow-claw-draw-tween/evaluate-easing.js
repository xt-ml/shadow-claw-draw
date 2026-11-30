/**
 * .agents/scripts/shadow-claw-draw-tween/evaluate-easing.js
 */

/** @import { TweenEasing } from "../types.js" */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";

/**
 * Evaluates a normalized easing curve at parameter `t` in `[0, 1]`.
 * @param {number} t
 * @param {TweenEasing | string} [easing="linear"]
 * @returns {number}
 */
export function evaluateEasing(t, easing = "linear") {
  const x = clamp(Number(t) || 0, 0, 1);
  switch (easing) {
    case "ease-in":
      return x * x * x;
    case "ease-out":
      return 1 - (1 - x) ** 3;
    case "ease-in-out":
      return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
    case "step":
      return x >= 1 ? 1 : 0;
    case "linear":
    default:
      return x;
  }
}
