/**
 * .agents/scripts/shadow-claw-draw-animation/compute-playback-sequence.js
 */

/** @import { AnimationDocument } from "../types.js" */

import { getEffectiveFrameRange } from "./get-effective-frame-range.js";

/**
 * Expands the effective frame range into frame indices (including ping-pong return pass).
 * @param {AnimationDocument | null | undefined} doc
 * @returns {number[]}
 */
export function computePlaybackSequence(doc) {
  const { start, end } = getEffectiveFrameRange(doc);
  /** @type {number[]} */
  const seq = [];
  for (let i = start; i <= end; i++) seq.push(i);
  if (doc?.loopMode === "pingpong" && seq.length > 2) {
    for (let i = end - 1; i > start; i--) seq.push(i);
  }
  return seq;
}
