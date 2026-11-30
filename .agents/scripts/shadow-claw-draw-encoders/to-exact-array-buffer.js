/**
 * .agents/scripts/shadow-claw-draw-encoders/to-exact-array-buffer.js
 */

/**
 * Returns an exact-length `ArrayBuffer` copy for a byte buffer or typed-array slice.
 * @param {ArrayBuffer | Uint8Array | ArrayBufferView} bytes
 * @returns {ArrayBuffer}
 */
export function toExactArrayBuffer(bytes) {
  if (bytes instanceof ArrayBuffer) return bytes;
  const view =
    bytes instanceof Uint8Array
      ? bytes
      : new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const copy = new Uint8Array(view.byteLength);
  copy.set(view);
  return copy.buffer;
}
