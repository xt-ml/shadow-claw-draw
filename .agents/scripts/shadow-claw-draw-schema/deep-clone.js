/**
 * .agents/scripts/shadow-claw-draw-schema/deep-clone.js
 */

/**
 * Deep-clones a structured value via `structuredClone` with JSON fallback.
 * @template T
 * @param {T} value
 * @returns {T}
 */
export function deepClone(value) {
  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value));
}
