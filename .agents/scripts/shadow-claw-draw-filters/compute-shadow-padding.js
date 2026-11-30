/**
 * .agents/scripts/shadow-claw-draw-filters/compute-shadow-padding.js
 */

/** @import { BitmapFilters } from "../types.js" */

/**
 * Computes extra pixel padding needed around a filtered image for drop-shadow overflow.
 * @param {Partial<BitmapFilters> | null | undefined} filters
 * @returns {number}
 */
export function computeShadowPadding(filters) {
  if (!filters) return 0;
  const sx = Math.abs(filters.shadowX?.val ?? 0);
  const sy = Math.abs(filters.shadowY?.val ?? 0);
  const sb = Math.abs(filters.shadowBlur?.val ?? 0);
  const pad = Math.max(sx + sb, sy + sb);
  return pad > 0 ? pad + 5 : 0;
}
