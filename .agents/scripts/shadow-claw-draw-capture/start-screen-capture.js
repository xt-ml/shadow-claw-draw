/**
 * .agents/scripts/shadow-claw-draw-capture/start-screen-capture.js
 */

/** @import { DrawGlobalThis, ManagedMediaStream, MediaStreamLike } from "../types.js" */

import { getMediaDevices } from "./get-media-devices.js";
import { buildAudioConstraints } from "./build-audio-constraints.js";
import { buildVideoConstraints } from "./build-video-constraints.js";
import { stopMediaStream } from "./stop-media-stream.js";

/**
 * Combines display video/audio tracks with a secondary microphone stream.
 * @param {MediaStream} primaryStream
 * @param {MediaStream | null | undefined} micStream
 * @returns {ManagedMediaStream | MediaStreamLike}
 */
function mergeMediaStreams(primaryStream, micStream) {
  const videoTracks = primaryStream?.getVideoTracks?.() || [];
  const primaryAudio = primaryStream?.getAudioTracks?.() || [];
  const micAudio = micStream?.getAudioTracks?.() || [];
  let audioTracks = [...primaryAudio, ...micAudio];
  /** @type {AudioContext | null} */
  let audioContext = null;

  const globals = /** @type {DrawGlobalThis | undefined} */ (
    typeof globalThis !== "undefined" ? globalThis : undefined
  );
  const AudioCtx = globals?.AudioContext || globals?.webkitAudioContext;
  if (primaryAudio.length > 0 && micAudio.length > 0 && AudioCtx) {
    try {
      audioContext = new AudioCtx();
      const dest = audioContext.createMediaStreamDestination();
      const s1 = new MediaStream(primaryAudio);
      const s2 = new MediaStream(micAudio);
      audioContext.createMediaStreamSource(s1).connect(dest);
      audioContext.createMediaStreamSource(s2).connect(dest);
      audioTracks = dest.stream.getAudioTracks();
    } catch (_) {
      try {
        audioContext?.close?.();
      } catch (_) {}
      audioContext = null;
    }
  }

  const allTracks = [...videoTracks, ...audioTracks];
  /** @type {ManagedMediaStream | MediaStreamLike} */
  let merged;
  if (typeof MediaStream !== "undefined") {
    merged = new MediaStream(allTracks);
  } else {
    merged = {
      getTracks: () => allTracks,
      getVideoTracks: () => videoTracks,
      getAudioTracks: () => audioTracks,
    };
  }
  merged._sourceStreams = /** @type {MediaStream[]} */ (
    [primaryStream, micStream].filter(Boolean)
  );
  if (audioContext) merged._audioContext = audioContext;
  return merged;
}

/**
 * Prompts the user for screen/tab capture, optionally mixed with microphone audio.
 * @param {{ includeSystemAudio?: boolean, includeMicrophone?: boolean, audioDeviceId?: string, resolutionPreset?: string, mediaDevices?: MediaDevices | null }} [options]
 * @returns {Promise<ManagedMediaStream | MediaStreamLike>}
 */
export async function startScreenCapture({
  includeSystemAudio = false,
  includeMicrophone = false,
  audioDeviceId = "",
  resolutionPreset = "source",
  mediaDevices,
} = {}) {
  const md = getMediaDevices(mediaDevices);
  if (!md || typeof md.getDisplayMedia !== "function") {
    throw new Error(
      "Screen capture (getDisplayMedia) is not supported in this browser.",
    );
  }
  const videoConstraint = buildVideoConstraints(
    resolutionPreset,
    /** @type {MediaTrackConstraints} */ ({ cursor: "always" }),
  );
  const displayStream = await md.getDisplayMedia({
    video: videoConstraint,
    audio: Boolean(includeSystemAudio),
  });
  if (!includeMicrophone) {
    return /** @type {ManagedMediaStream} */ (displayStream);
  }
  if (typeof md.getUserMedia !== "function") {
    stopMediaStream(displayStream);
    throw new Error(
      "Microphone capture (getUserMedia) is not supported in this browser.",
    );
  }
  /** @type {MediaStream} */
  let micStream;
  try {
    micStream = await md.getUserMedia({
      video: false,
      audio: buildAudioConstraints({ enabled: true, deviceId: audioDeviceId }),
    });
  } catch (err) {
    stopMediaStream(displayStream);
    throw err;
  }
  return mergeMediaStreams(displayStream, micStream);
}
