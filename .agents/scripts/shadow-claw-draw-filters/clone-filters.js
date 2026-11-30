/**
 * .agents/scripts/shadow-claw-draw-filters/clone-filters.js
 */

/** @import { BitmapFilters } from "../types.js" */

import { createDefaultFilters } from "./create-default-filters.js";

/**
 * Clones a `BitmapFilters` map (or creates defaults if omitted).
 * @param {Partial<BitmapFilters> | null | undefined} [filters]
 * @returns {BitmapFilters}
 */
export function cloneFilters(filters) {
  const src = /** @type {BitmapFilters} */ (
    filters ? { ...createDefaultFilters(), ...filters } : createDefaultFilters()
  );
  const out = createDefaultFilters();
  for (const key of /** @type {Array<keyof BitmapFilters>} */ (
    Object.keys(out)
  )) {
    out[key] = { ...src[key] };
  }
  return out;
}
