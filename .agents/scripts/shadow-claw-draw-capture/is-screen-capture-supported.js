/**
 * .agents/scripts/shadow-claw-draw-capture/is-screen-capture-supported.js
 */

/**
 * Returns `true` when `navigator.mediaDevices.getDisplayMedia` is available.
 * @returns {boolean}
 */
export function isScreenCaptureSupported() {
  return Boolean(
    typeof navigator !== "undefined" &&
    navigator.mediaDevices &&
    typeof navigator.mediaDevices.getDisplayMedia === "function",
  );
}
