/**
 * .agents/scripts/shadow-claw-draw-animation/create-animation-frame.js
 */

/** @import { AnimationFrame, AnimationFrameOptions } from "../types.js" */

import {
  ANIMATION_MODES,
  DEFAULT_ANIMATION_DELAY_MS,
  DEFAULT_ANIMATION_BITMAP_WIDTH,
  DEFAULT_ANIMATION_BITMAP_HEIGHT,
  DEFAULT_ANIMATION_VECTOR_WIDTH,
  DEFAULT_ANIMATION_VECTOR_HEIGHT,
  DEFAULT_VECTOR_BACKGROUND,
  DEFAULT_BITMAP_BACKGROUND,
  MIN_FRAME_DELAY_MS,
  MAX_FRAME_DELAY_MS,
} from "../shadow-claw-draw-schema/constants.js";
import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { createUid } from "../shadow-claw-draw-schema/create-uid.js";
import { createVectorDocument } from "../shadow-claw-draw-vector/create-vector-document.js";
import { createBitmapDocument } from "../shadow-claw-draw-bitmap/create-bitmap-document.js";
import { cloneFrameDoc } from "./clone-frame-doc.js";

/**
 * Constructs a timeline `AnimationFrame` backed by either a Vector or Bitmap document.
 * @param {AnimationFrameOptions} [options]
 * @returns {AnimationFrame}
 */
export function createAnimationFrame({
  id,
  name = "Frame 1",
  delayMs = DEFAULT_ANIMATION_DELAY_MS,
  easing = "linear",
  mode = "vector",
  width,
  height,
  background,
  doc = null,
} = {}) {
  const m = ANIMATION_MODES.includes(mode) ? mode : "vector";
  const w =
    width ||
    (m === "bitmap"
      ? DEFAULT_ANIMATION_BITMAP_WIDTH
      : DEFAULT_ANIMATION_VECTOR_WIDTH);
  const h =
    height ||
    (m === "bitmap"
      ? DEFAULT_ANIMATION_BITMAP_HEIGHT
      : DEFAULT_ANIMATION_VECTOR_HEIGHT);
  const bg =
    background ??
    (m === "bitmap" ? DEFAULT_BITMAP_BACKGROUND : DEFAULT_VECTOR_BACKGROUND);

  const frameDoc = doc
    ? cloneFrameDoc(doc, m, { deepCopyPixels: false })
    : m === "bitmap"
      ? createBitmapDocument({ width: w, height: h, background: bg, name })
      : createVectorDocument({ width: w, height: h, background: bg, name });

  return {
    id: id || createUid("frame"),
    name: String(name || "Frame"),
    delayMs: clamp(Math.round(delayMs), MIN_FRAME_DELAY_MS, MAX_FRAME_DELAY_MS),
    easing: String(easing || "linear"),
    doc: frameDoc,
  };
}
