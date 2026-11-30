/**
 * .agents/scripts/shadow-claw-draw-filters/create-default-filters.js
 */

/** @import { BitmapFilters } from "../types.js" */

/**
 * Creates a fresh default 12-slider `BitmapFilters` configuration.
 * @returns {BitmapFilters}
 */
export function createDefaultFilters() {
  return {
    blur: { val: 0, min: 0, max: 10, step: 0.1, def: 0, unit: "px" },
    brightness: { val: 1, min: 0, max: 3, step: 0.01, def: 1, unit: "" },
    contrast: { val: 1, min: 0, max: 3, step: 0.01, def: 1, unit: "" },
    saturation: { val: 1, min: 0, max: 3, step: 0.01, def: 1, unit: "" },
    grayscale: { val: 0, min: 0, max: 1, step: 0.01, def: 0, unit: "" },
    hueRotate: { val: 0, min: 0, max: 360, step: 1, def: 0, unit: "°" },
    invert: { val: 0, min: 0, max: 1, step: 0.01, def: 0, unit: "" },
    opacity: { val: 1, min: 0, max: 1, step: 0.01, def: 1, unit: "" },
    sepia: { val: 0, min: 0, max: 1, step: 0.01, def: 0, unit: "" },
    shadowX: { val: 0, min: -20, max: 20, step: 1, def: 0, unit: "px" },
    shadowY: { val: 0, min: -20, max: 20, step: 1, def: 0, unit: "px" },
    shadowBlur: { val: 0, min: 0, max: 20, step: 0.5, def: 0, unit: "px" },
  };
}
