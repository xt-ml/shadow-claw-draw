/**
 * .agents/scripts/shadow-claw-draw-filters/reset-filters.js
 */

/** @import { BitmapFilters } from "../types.js" */

import { cloneFilters } from "./clone-filters.js";

/**
 * Resets every filter slider's `val` back to its `def` default.
 * @param {Partial<BitmapFilters> | null | undefined} [filters]
 * @returns {BitmapFilters}
 */
export function resetFilters(filters) {
  const out = cloneFilters(filters);
  for (const key of /** @type {Array<keyof BitmapFilters>} */ (
    Object.keys(out)
  )) {
    out[key].val = out[key].def;
  }
  return out;
}
