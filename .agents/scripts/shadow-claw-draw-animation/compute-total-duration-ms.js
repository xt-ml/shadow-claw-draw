/**
 * .agents/scripts/shadow-claw-draw-animation/compute-total-duration-ms.js
 */

/** @import { AnimationDocument } from "../types.js" */

import { DEFAULT_ANIMATION_DELAY_MS } from "../shadow-claw-draw-schema/constants.js";
import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { computePlaybackSequence } from "./compute-playback-sequence.js";

/**
 * Computes total trimmed playback cycle duration in milliseconds adjusted for `speedMultiplier`.
 * @param {AnimationDocument | null | undefined} doc
 * @returns {number}
 */
export function computeTotalDurationMs(doc) {
  const seq = computePlaybackSequence(doc);
  const speed = clamp(Number(doc?.speedMultiplier) || 1, 0.25, 4);
  let total = 0;
  for (const idx of seq) {
    total += Math.round(
      (doc?.frames?.[idx]?.delayMs ?? DEFAULT_ANIMATION_DELAY_MS) / speed,
    );
  }
  return total;
}
