/**
 * .agents/scripts/shadow-claw-draw-capture/list-audio-input-devices.js
 */

/** @import { AudioInputDevice } from "../types.js" */

import { getMediaDevices } from "./get-media-devices.js";

/**
 * Enumerates available audio input devices (microphones).
 * @param {MediaDevices | null | undefined} [mediaDevices]
 * @returns {Promise<AudioInputDevice[]>}
 */
export async function listAudioInputDevices(mediaDevices) {
  const md = getMediaDevices(mediaDevices);
  if (!md || typeof md.enumerateDevices !== "function") return [];
  try {
    const devices = await md.enumerateDevices();
    return (devices || [])
      .filter((d) => d && d.kind === "audioinput")
      .map((d, i) => ({
        deviceId: d.deviceId || "",
        label: d.label || `Microphone ${i + 1}`,
      }));
  } catch (_) {
    return [];
  }
}
