/**
 * .agents/scripts/shadow-claw-draw-capture/start-webcam-capture.js
 */

import { getMediaDevices } from "./get-media-devices.js";
import { buildAudioConstraints } from "./build-audio-constraints.js";
import { buildVideoConstraints } from "./build-video-constraints.js";

/**
 * Starts camera (and optional microphone) `MediaStream` capture.
 * @param {{ includeMicrophone?: boolean, audioDeviceId?: string, resolutionPreset?: string, mediaDevices?: MediaDevices | null }} [options]
 * @returns {Promise<MediaStream>}
 */
export async function startWebcamCapture({
  includeMicrophone = false,
  audioDeviceId = "",
  resolutionPreset = "source",
  mediaDevices,
} = {}) {
  const md = getMediaDevices(mediaDevices);
  if (!md || typeof md.getUserMedia !== "function") {
    throw new Error(
      "Webcam capture (getUserMedia) is not supported in this browser.",
    );
  }
  return await md.getUserMedia({
    video: buildVideoConstraints(resolutionPreset),
    audio: buildAudioConstraints({
      enabled: includeMicrophone,
      deviceId: audioDeviceId,
    }),
  });
}
