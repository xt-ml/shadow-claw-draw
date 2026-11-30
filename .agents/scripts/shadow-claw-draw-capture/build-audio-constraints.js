/**
 * .agents/scripts/shadow-claw-draw-capture/build-audio-constraints.js
 */

/** @import { AudioConstraintOptions } from "../types.js" */

/**
 * Builds WebRTC `MediaTrackConstraints | false` for microphone capture.
 * @param {AudioConstraintOptions} [options]
 * @returns {boolean | MediaTrackConstraints}
 */
export function buildAudioConstraints({
  enabled = false,
  deviceId = "",
  echoCancellation = true,
  noiseSuppression = true,
  autoGainControl = true,
} = {}) {
  if (!enabled) return false;
  /** @type {MediaTrackConstraints} */
  const constraints = {
    echoCancellation: Boolean(echoCancellation),
    noiseSuppression: Boolean(noiseSuppression),
    autoGainControl: Boolean(autoGainControl),
  };
  if (deviceId) {
    constraints.deviceId = { exact: String(deviceId) };
  }
  return constraints;
}
