/**
 * .agents/scripts/shadow-claw-draw-capture/is-microphone-capture-supported.js
 */

import { isWebcamCaptureSupported } from "./is-webcam-capture-supported.js";

/**
 * Returns `true` when microphone audio capture is supported via `getUserMedia`.
 * @returns {boolean}
 */
export function isMicrophoneCaptureSupported() {
  return isWebcamCaptureSupported();
}
