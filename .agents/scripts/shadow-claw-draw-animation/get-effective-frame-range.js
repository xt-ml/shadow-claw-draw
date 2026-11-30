/**
 * .agents/scripts/shadow-claw-draw-animation/get-effective-frame-range.js
 */

/** @import { AnimationDocument } from "../types.js" */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";

/**
 * Returns clamped inclusive `[start, end]` trim indices for playback and export.
 * @param {AnimationDocument | null | undefined} doc
 * @returns {{ start: number, end: number }}
 */
export function getEffectiveFrameRange(doc) {
  const maxIdx = Math.max(0, (doc?.frames?.length || 1) - 1);
  const rawStart = clamp(Math.round(doc?.trimStart ?? 0), 0, maxIdx);
  const rawEnd = clamp(Math.round(doc?.trimEnd ?? maxIdx), rawStart, maxIdx);
  return { start: rawStart, end: rawEnd };
}
