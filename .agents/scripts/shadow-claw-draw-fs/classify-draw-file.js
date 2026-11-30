/**
 * .agents/scripts/shadow-claw-draw-fs/classify-draw-file.js
 */

/** @import { DrawFileClassification, DrawFileFormat } from "../types.js" */

/**
 * Classifies a workspace filename by ShadowClaw Draw format and studio category.
 * @param {string} filename
 * @returns {DrawFileClassification}
 */
export function classifyDrawFile(filename) {
  const lower = String(filename || "").toLowerCase();
  if (lower.endsWith(".svg")) {
    return { format: "svg", isVector: true, isBitmap: false, isProject: true };
  }
  if (lower.endsWith(".scdraw-anim.json")) {
    return {
      format: "scdraw-anim-json",
      isVector: false,
      isBitmap: false,
      isProject: true,
      isAnimation: true,
    };
  }
  if (lower.endsWith(".scdraw.json") || lower.endsWith(".json")) {
    return {
      format: "scdraw-json",
      isVector: false,
      isBitmap: false,
      isProject: true,
    };
  }
  if (lower.endsWith(".gif")) {
    return {
      format: "gif",
      isVector: false,
      isBitmap: true,
      isProject: false,
      isAnimation: true,
    };
  }
  if (lower.endsWith(".apng")) {
    return {
      format: "apng",
      isVector: false,
      isBitmap: true,
      isProject: false,
      isAnimation: true,
    };
  }
  if (lower.endsWith(".webm") || lower.endsWith(".mp4")) {
    return {
      format: lower.endsWith(".mp4") ? "mp4" : "webm",
      isVector: false,
      isBitmap: false,
      isProject: false,
      isAnimation: true,
    };
  }
  if (
    lower.endsWith(".png") ||
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".webp")
  ) {
    /** @type {DrawFileFormat} */
    const format = lower.endsWith(".png")
      ? "png"
      : lower.endsWith(".webp")
        ? "webp"
        : "jpeg";
    return { format, isVector: false, isBitmap: true, isProject: false };
  }
  return {
    format: "other",
    isVector: false,
    isBitmap: false,
    isProject: false,
  };
}
