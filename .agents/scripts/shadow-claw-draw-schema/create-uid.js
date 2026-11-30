/**
 * .agents/scripts/shadow-claw-draw-schema/create-uid.js
 */

/** @type {number} */
let uidCounter = 0;

/**
 * Generates a compact collision-resistant ID with a given prefix.
 * @param {string} [prefix="scdraw"]
 * @returns {string}
 */
export function createUid(prefix = "scdraw") {
  uidCounter = (uidCounter + 1) % 1000000;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
