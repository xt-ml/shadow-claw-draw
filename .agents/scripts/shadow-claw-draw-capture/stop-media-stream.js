/**
 * .agents/scripts/shadow-claw-draw-capture/stop-media-stream.js
 */

/** @import { ManagedMediaStream, MediaStreamLike } from "../types.js" */

/**
 * Stops all active tracks, merged source streams, and audio contexts attached to a stream.
 * @param {ManagedMediaStream | MediaStreamLike | null | undefined} stream
 * @returns {void}
 */
export function stopMediaStream(stream) {
  if (!stream) return;
  if (typeof stream.getTracks === "function") {
    for (const track of stream.getTracks()) {
      try {
        track.stop();
      } catch (_) {}
    }
  }
  if (Array.isArray(stream._sourceStreams)) {
    for (const src of stream._sourceStreams) {
      stopMediaStream(src);
    }
  }
  if (
    stream._audioContext &&
    typeof stream._audioContext.close === "function"
  ) {
    try {
      stream._audioContext.close();
    } catch (_) {}
  }
}
