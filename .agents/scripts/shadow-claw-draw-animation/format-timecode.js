/**
 * .agents/scripts/shadow-claw-draw-animation/format-timecode.js
 */

/**
 * Formats milliseconds into `MM:SS.CS` playback timecode.
 * @param {number} ms
 * @returns {string}
 */
export function formatTimecode(ms) {
  const safeMs = Math.max(0, Math.round(Number(ms) || 0));
  const totalSec = Math.floor(safeMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const cs = Math.floor((safeMs % 1000) / 10);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}
