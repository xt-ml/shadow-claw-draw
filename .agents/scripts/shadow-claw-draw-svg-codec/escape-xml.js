/**
 * .agents/scripts/shadow-claw-draw-svg-codec/escape-xml.js
 */

/**
 * Escapes XML special characters in an attribute or text string.
 * @param {unknown} str
 * @returns {string}
 */
export function escapeXml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
