/**
 * .agents/scripts/shadow-claw-draw-animation/create-animation-document.js
 */

/** @import { AnimationDocument, AnimationDocumentOptions } from "../types.js" */

import {
  ANIMATION_SCHEMA_VERSION,
  ANIMATION_MODES,
  ANIMATION_LOOP_MODES,
  DEFAULT_ANIMATION_FPS,
  DEFAULT_ANIMATION_BITMAP_WIDTH,
  DEFAULT_ANIMATION_BITMAP_HEIGHT,
  DEFAULT_ANIMATION_VECTOR_WIDTH,
  DEFAULT_ANIMATION_VECTOR_HEIGHT,
  DEFAULT_VECTOR_BACKGROUND,
  DEFAULT_BITMAP_BACKGROUND,
  MIN_CANVAS_SIZE,
  MAX_CANVAS_SIZE,
  MIN_FRAME_DELAY_MS,
  MAX_FRAME_DELAY_MS,
  SPEED_MULTIPLIERS,
} from "../shadow-claw-draw-schema/constants.js";
import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { createAnimationFrame } from "./create-animation-frame.js";

/**
 * Creates a schema v1 `AnimationDocument` with default onion-skinning, export settings, and Frame 1.
 * @param {AnimationDocumentOptions} [options]
 * @returns {AnimationDocument}
 */
export function createAnimationDocument({
  mode = "vector",
  width,
  height,
  background,
  fps = DEFAULT_ANIMATION_FPS,
  loopCount = 0,
  loopMode = "loop",
  speedMultiplier = 1,
  name = "Untitled Animation",
} = {}) {
  const m = ANIMATION_MODES.includes(mode) ? mode : "vector";
  const w = clamp(
    Math.round(
      width ??
        (m === "bitmap"
          ? DEFAULT_ANIMATION_BITMAP_WIDTH
          : DEFAULT_ANIMATION_VECTOR_WIDTH),
    ),
    MIN_CANVAS_SIZE,
    MAX_CANVAS_SIZE,
  );
  const h = clamp(
    Math.round(
      height ??
        (m === "bitmap"
          ? DEFAULT_ANIMATION_BITMAP_HEIGHT
          : DEFAULT_ANIMATION_VECTOR_HEIGHT),
    ),
    MIN_CANVAS_SIZE,
    MAX_CANVAS_SIZE,
  );
  const bg =
    background ??
    (m === "bitmap" ? DEFAULT_BITMAP_BACKGROUND : DEFAULT_VECTOR_BACKGROUND);
  const safeFps = clamp(Number(fps) || DEFAULT_ANIMATION_FPS, 1, 60);
  const defaultDelay = clamp(
    Math.round(1000 / safeFps),
    MIN_FRAME_DELAY_MS,
    MAX_FRAME_DELAY_MS,
  );

  return {
    schemaVersion: ANIMATION_SCHEMA_VERSION,
    name: String(name || "Untitled Animation"),
    mode: m,
    width: w,
    height: h,
    background: String(bg),
    fps: safeFps,
    loopCount: clamp(Math.round(loopCount || 0), 0, 65535),
    loopMode: ANIMATION_LOOP_MODES.includes(loopMode) ? loopMode : "loop",
    speedMultiplier: SPEED_MULTIPLIERS.includes(speedMultiplier)
      ? speedMultiplier
      : 1,
    trimStart: 0,
    trimEnd: 0,
    onionSkin: {
      enabled: true,
      prevFrames: 1,
      nextFrames: 1,
      prevOpacity: 0.28,
      nextOpacity: 0.22,
      prevTint: "#ef4444",
      nextTint: "#38bdf8",
    },
    exportSettings: {
      format: "gif",
      gifEngine: "native",
      dither: "bayer",
      colors: 200,
      optimizeDelta: true,
      quality: 85,
      videoBitrateKbps: 0,
      resolutionPreset: "source",
      outputWidth: 0,
      outputHeight: 0,
      includeAudio: true,
      audioBitrateKbps: 128,
      gifsicleLossy: 0,
      resizeMax: 0,
      svgEngine: "smil",
      svgInterpolate: true,
      includeBackgroundRect: true,
      spriteColumns: 0,
      spritePadding: 0,
    },
    frames: [
      createAnimationFrame({
        name: "Frame 1",
        delayMs: defaultDelay,
        mode: m,
        width: w,
        height: h,
        background: bg,
      }),
    ],
  };
}
