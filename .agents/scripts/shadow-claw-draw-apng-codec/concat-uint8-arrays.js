/**
 * .agents/scripts/shadow-claw-draw-apng-codec/concat-uint8-arrays.js
 */

/**
 * Concatenates an array of `Uint8Array` slices into one contiguous `Uint8Array`.
 * @param {Uint8Array[]} parts
 * @returns {Uint8Array}
 */
export function concatUint8Arrays(parts) {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}
