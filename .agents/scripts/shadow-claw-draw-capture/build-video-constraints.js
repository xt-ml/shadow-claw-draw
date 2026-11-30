/**
 * .agents/scripts/shadow-claw-draw-capture/build-video-constraints.js
 */

/** @type {Record<string, { width: number, height: number }>} */
const CAPTURE_RESOLUTIONS = {
  "360p": { width: 640, height: 360 },
  "480p": { width: 854, height: 480 },
  "720p": { width: 1280, height: 720 },
  "1080p": { width: 1920, height: 1080 },
};

/**
 * Builds `MediaTrackConstraints | true` for capture presets merged with optional overrides.
 * @param {string} [resolutionPreset="source"]
 * @param {MediaTrackConstraints} [extra]
 * @returns {boolean | MediaTrackConstraints}
 */
export function buildVideoConstraints(resolutionPreset = "source", extra = {}) {
  const target = CAPTURE_RESOLUTIONS[resolutionPreset];
  const hasExtra = extra && Object.keys(extra).length > 0;
  if (!target) {
    return hasExtra ? { ...extra } : true;
  }
  return {
    width: { ideal: target.width },
    height: { ideal: target.height },
    ...(hasExtra ? extra : {}),
  };
}
