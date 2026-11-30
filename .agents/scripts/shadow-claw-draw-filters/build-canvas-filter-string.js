/**
 * .agents/scripts/shadow-claw-draw-filters/build-canvas-filter-string.js
 */

/** @import { BitmapFilters } from "../types.js" */

import { DEFAULT_SHADOW_COLOR } from "./constants.js";

/**
 * Builds a CSS/Canvas2D `ctx.filter` string from a `BitmapFilters` configuration.
 * @param {Partial<BitmapFilters> | null | undefined} filters
 * @param {string} [shadowColor=DEFAULT_SHADOW_COLOR]
 * @returns {string}
 */
export function buildCanvasFilterString(
  filters,
  shadowColor = DEFAULT_SHADOW_COLOR,
) {
  const f = [];
  if (!filters) return "none";

  if (filters.blur && filters.blur.val > 0) {
    f.push(`blur(${filters.blur.val}px)`);
  }
  if (filters.brightness && filters.brightness.val !== 1) {
    f.push(`brightness(${filters.brightness.val})`);
  }
  if (filters.contrast && filters.contrast.val !== 1) {
    f.push(`contrast(${filters.contrast.val})`);
  }
  if (filters.saturation && filters.saturation.val !== 1) {
    f.push(`saturate(${filters.saturation.val})`);
  }
  if (filters.grayscale && filters.grayscale.val > 0) {
    f.push(`grayscale(${filters.grayscale.val})`);
  }
  if (filters.hueRotate && filters.hueRotate.val !== 0) {
    f.push(`hue-rotate(${filters.hueRotate.val}deg)`);
  }
  if (filters.invert && filters.invert.val > 0) {
    f.push(`invert(${filters.invert.val})`);
  }
  if (filters.opacity && filters.opacity.val !== 1) {
    f.push(`opacity(${filters.opacity.val})`);
  }
  if (filters.sepia && filters.sepia.val > 0) {
    f.push(`sepia(${filters.sepia.val})`);
  }

  const sx = filters.shadowX?.val ?? 0;
  const sy = filters.shadowY?.val ?? 0;
  const sb = filters.shadowBlur?.val ?? 0;
  if (sx !== 0 || sy !== 0 || sb > 0) {
    f.push(
      `drop-shadow(${sx}px ${sy}px ${sb}px ${shadowColor || DEFAULT_SHADOW_COLOR})`,
    );
  }

  return f.join(" ") || "none";
}
