/**
 * .agents/scripts/shadow-claw-draw-capture/select-recorder-mime-type.js
 */

/**
 * Selects the best supported `MediaRecorder` MIME type for video and/or audio streams.
 * @param {{ hasVideo?: boolean, hasAudio?: boolean }} [options]
 * @returns {string}
 */
export function selectRecorderMimeType({
  hasVideo = true,
  hasAudio = false,
} = {}) {
  /** @type {(mime: string) => boolean} */
  const isSupported =
    typeof MediaRecorder !== "undefined" &&
    typeof MediaRecorder.isTypeSupported === "function"
      ? (mime) => MediaRecorder.isTypeSupported(mime)
      : () => false;

  /** @type {string[]} */
  let candidates;
  if (!hasVideo && hasAudio) {
    candidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/ogg;codecs=opus",
    ];
  } else if (hasVideo && hasAudio) {
    candidates = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm; codecs=vp9",
      "video/webm; codecs=vp8",
      "video/webm",
    ];
  } else {
    candidates = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm; codecs=vp9",
      "video/webm; codecs=vp8",
      "video/webm",
    ];
  }

  for (const mime of candidates) {
    if (isSupported(mime)) return mime;
  }
  return !hasVideo && hasAudio ? "audio/webm" : "video/webm";
}
