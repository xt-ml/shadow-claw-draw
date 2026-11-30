/**
 * .agents/scripts/shadow-claw-draw-capture/get-media-devices.js
 */

/**
 * Resolves `navigator.mediaDevices` or returns an injected test `MediaDevices` shim.
 * @param {MediaDevices | null | undefined} [override]
 * @returns {MediaDevices | null}
 */
export function getMediaDevices(override) {
  if (override) return override;
  return typeof navigator !== "undefined" && navigator.mediaDevices
    ? navigator.mediaDevices
    : null;
}
