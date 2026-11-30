/**
 * .agents/scripts/shadow-claw-draw-encoders/encode-animation-to-svg.js
 */

/** @import { AnimatedSvgSerializeOptions, AnimationDocument, EncodeAnimationResult } from "../types.js" */

import { serializeAnimatedVectorDocumentToSvg } from "../shadow-claw-draw-anim-svg/serialize-animated-vector-document-to-svg.js";

/**
 * Encodes a vector `AnimationDocument` to a self-contained SMIL or CSS Animated SVG artifact.
 * @param {AnimationDocument} animDoc
 * @param {AnimatedSvgSerializeOptions} [options]
 * @returns {EncodeAnimationResult}
 */
export function encodeAnimationToSvg(animDoc, options = {}) {
  const text = serializeAnimatedVectorDocumentToSvg(animDoc, options);
  const bytes = new TextEncoder().encode(text);
  return {
    text,
    bytes,
    mimeType: "image/svg+xml",
    extension: "svg",
    engineUsed: options.engine === "css" ? "css-svg" : "smil-svg",
  };
}
