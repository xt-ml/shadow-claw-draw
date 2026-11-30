/**
 * .agents/scripts/shadow-claw-draw-capture/is-webcam-capture-supported.js
 */

/**
 * Returns `true` when `navigator.mediaDevices.getUserMedia` is available.
 * @returns {boolean}
 */
export function isWebcamCaptureSupported() {
  return Boolean(
    typeof navigator !== "undefined" &&
    navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === "function",
  );
}
