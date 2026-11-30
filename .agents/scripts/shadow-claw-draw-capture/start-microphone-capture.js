/**
 * .agents/scripts/shadow-claw-draw-capture/start-microphone-capture.js
 */

import { getMediaDevices } from "./get-media-devices.js";
import { buildAudioConstraints } from "./build-audio-constraints.js";

/**
 * Starts audio-only microphone `MediaStream` capture.
 * @param {{ audioDeviceId?: string, mediaDevices?: MediaDevices | null }} [options]
 * @returns {Promise<MediaStream>}
 */
export async function startMicrophoneCapture({
  audioDeviceId = "",
  mediaDevices,
} = {}) {
  const md = getMediaDevices(mediaDevices);
  if (!md || typeof md.getUserMedia !== "function") {
    throw new Error(
      "Microphone capture (getUserMedia) is not supported in this browser.",
    );
  }
  return await md.getUserMedia({
    video: false,
    audio: buildAudioConstraints({ enabled: true, deviceId: audioDeviceId }),
  });
}
