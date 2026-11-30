/**
 * .agents/scripts/shadow-claw-draw-filters/format-filter-value.js
 */

/** @import { FilterNumericSpec } from "../types.js" */

/**
 * Formats a filter slider value with precision and unit suffix.
 * @param {string} key
 * @param {FilterNumericSpec | null | undefined} control
 * @returns {string}
 */
export function formatFilterValue(key, control) {
  if (!control) return "";
  const val = Number(control.val ?? 0);
  if (key === "hueRotate") return `${Math.round(val)}${control.unit}`;
  if (key === "blur" || key === "shadowBlur")
    return `${val.toFixed(1)}${control.unit}`;
  if (key.startsWith("shadow")) return `${val.toFixed(0)}${control.unit}`;
  return `${val.toFixed(2)}${control.unit}`;
}
