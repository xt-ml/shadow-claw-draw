/**
 * .agents/scripts/shadow-claw-draw-svg-codec/unescape-xml.js
 */

/**
 * Decodes basic XML character entities back to literal characters.
 * @param {unknown} str
 * @returns {string}
 */
export function unescapeXml(str) {
  return String(str ?? "")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
}
