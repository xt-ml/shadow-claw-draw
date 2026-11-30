/**
 * .agents/scripts/shadow-claw-draw-filters/get-filter-label.js
 */

/** @import { FilterKey } from "../types.js" */

/** @type {Record<string, string>} */
const LABELS = {
  blur: "Blur",
  brightness: "Brightness",
  contrast: "Contrast",
  saturation: "Saturation",
  grayscale: "Grayscale",
  hueRotate: "Hue Rotate",
  invert: "Invert",
  opacity: "Opacity",
  sepia: "Sepia",
  shadow: "Drop Shadow",
};

/**
 * Returns the human-readable UI label for a filter key.
 * @param {FilterKey | string} key
 * @returns {string}
 */
export function getFilterLabel(key) {
  return LABELS[key] || key;
}
