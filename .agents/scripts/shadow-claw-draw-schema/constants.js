/**
 * .agents/scripts/shadow-claw-draw-schema/constants.js
 */

/**
 * @import {
 *   AnimationLoopMode,
 *   AnimationMode,
 *   BitmapToolId,
 *   BlendMode,
 *   DisposalMode,
 *   DitherMode,
 *   ExportFormat,
 *   ResolutionPreset,
 *   StrokeLinecap,
 *   StrokeLinejoin,
 *   TweenEasing,
 *   VectorStyle,
 *   VectorToolId,
 * } from "../types.js"
 */

/** @type {1} */
export const VECTOR_SCHEMA_VERSION = 1;
/** @type {1} */
export const BITMAP_SCHEMA_VERSION = 1;
/** @type {1} */
export const ANIMATION_SCHEMA_VERSION = 1;

/** @type {1024} */
export const DEFAULT_CANVAS_WIDTH = 1024;
/** @type {768} */
export const DEFAULT_CANVAS_HEIGHT = 768;
/** @type {512} */
export const DEFAULT_ANIMATION_BITMAP_WIDTH = 512;
/** @type {512} */
export const DEFAULT_ANIMATION_BITMAP_HEIGHT = 512;
/** @type {800} */
export const DEFAULT_ANIMATION_VECTOR_WIDTH = 800;
/** @type {600} */
export const DEFAULT_ANIMATION_VECTOR_HEIGHT = 600;
/** @type {string} */
export const DEFAULT_VECTOR_BACKGROUND = "#ffffff";
/** @type {string} */
export const DEFAULT_BITMAP_BACKGROUND = "transparent";

/** @type {4096} */
export const MAX_CANVAS_SIZE = 4096;
/** @type {16} */
export const MIN_CANVAS_SIZE = 16;
/** @type {100} */
export const MAX_HISTORY = 100;
/** @type {25} */
export const MAX_ANIMATION_BITMAP_HISTORY = 25;

/** @type {readonly AnimationMode[]} */
export const ANIMATION_MODES = ["vector", "bitmap"];
/** @type {12} */
export const DEFAULT_ANIMATION_FPS = 12;
/** @type {83} */
export const DEFAULT_ANIMATION_DELAY_MS = 83;
/** @type {20} */
export const MIN_FRAME_DELAY_MS = 20;
/** @type {10000} */
export const MAX_FRAME_DELAY_MS = 10000;
/** @type {500} */
export const MAX_ANIMATION_FRAMES = 500;
/** @type {readonly AnimationLoopMode[]} */
export const ANIMATION_LOOP_MODES = ["loop", "once", "pingpong"];
/** @type {readonly number[]} */
export const SPEED_MULTIPLIERS = [0.25, 0.5, 1, 2, 4];
/** @type {readonly DisposalMode[]} */
export const DISPOSAL_MODES = ["unspecified", "combine", "replace"];
/** @type {readonly DitherMode[]} */
export const DITHER_MODES = [
  "bayer",
  "floyd-steinberg",
  "floyd-steinberg-low-bleed",
  "none",
];
/** @type {readonly TweenEasing[]} */
export const TWEEN_EASINGS = [
  "linear",
  "ease-in",
  "ease-out",
  "ease-in-out",
  "step",
];
/** @type {readonly ExportFormat[]} */
export const EXPORT_FORMATS = [
  "gif",
  "apng",
  "svg",
  "webm",
  "mp4",
  "spritesheet",
];
/** @type {readonly ResolutionPreset[]} */
export const RESOLUTION_PRESETS = [
  "source",
  "360p",
  "480p",
  "720p",
  "1080p",
  "square-512",
  "square-1080",
  "custom",
];
/** @type {readonly number[]} */
export const AUDIO_BITRATE_PRESETS = [64, 96, 128, 192, 256, 320];

/** @type {readonly VectorToolId[]} */
export const VECTOR_TOOLS = [
  "select",
  "node",
  "pen",
  "pencil",
  "rect",
  "ellipse",
  "polygon",
  "star",
  "line",
  "text",
  "eyedropper",
  "hand",
  "zoom",
];

/** @type {readonly BitmapToolId[]} */
export const BITMAP_TOOLS = [
  "brush",
  "pencil",
  "eraser",
  "fill",
  "select",
  "eyedropper",
  "move",
  "hand",
];

/** @type {readonly BlendMode[]} */
export const BLEND_MODES = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "difference",
  "add",
];

/** @type {readonly StrokeLinecap[]} */
export const STROKE_LINECAPS = ["butt", "round", "square"];
/** @type {readonly StrokeLinejoin[]} */
export const STROKE_LINEJOINS = ["miter", "round", "bevel"];

/** @type {VectorStyle} */
export const DEFAULT_STYLE = {
  fill: "#38bdf8",
  stroke: "#0f172a",
  strokeWidth: 2,
  fillOpacity: 1,
  strokeOpacity: 1,
  strokeDasharray: "",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  opacity: 1,
};
