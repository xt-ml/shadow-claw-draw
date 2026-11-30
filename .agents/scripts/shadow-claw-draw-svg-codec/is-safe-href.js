/**
 * .agents/scripts/shadow-claw-draw-svg-codec/is-safe-href.js
 */

/**
 * Validates that an image `href` URL is safe for SVG serialization/parsing.
 * @param {unknown} href
 * @returns {boolean}
 */
export function isSafeHref(href) {
  const clean = String(href || "").trim();
  if (!clean) return false;
  if (/^(javascript|vbscript):/i.test(clean)) return false;
  if (/^data:/i.test(clean)) {
    return /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);/i.test(clean);
  }
  return true;
}
