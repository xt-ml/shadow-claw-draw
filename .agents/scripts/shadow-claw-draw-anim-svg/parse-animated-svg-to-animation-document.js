/**
 * .agents/scripts/shadow-claw-draw-anim-svg/parse-animated-svg-to-animation-document.js
 */

/** @import { AnimationDocument, AnimationLoopMode } from "../types.js" */

import { unescapeXml } from "../shadow-claw-draw-svg-codec/unescape-xml.js";
import { parseSvgToVectorDocument } from "../shadow-claw-draw-svg-codec/parse-svg-to-vector-document.js";
import { createAnimationDocument } from "../shadow-claw-draw-animation/create-animation-document.js";
import { createAnimationFrame } from "../shadow-claw-draw-animation/create-animation-frame.js";

/**
 * Parse a ShadowClaw Animated SVG (or fallback static SVG) into an AnimationDocument.
 * @param {string} svgString
 * @returns {AnimationDocument}
 */
export function parseAnimatedSvgToAnimationDocument(svgString) {
  const raw = String(svgString || "");
  const rootMatch = raw.match(/<svg\b([^>]*)>/i);
  const rootAttrs = rootMatch ? rootMatch[1] : "";
  /**
   * @param {string} name
   * @returns {string | null}
   */
  const attr = (name) => {
    const m = rootAttrs.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`, "i"));
    return m ? unescapeXml(m[1]) : null;
  };

  const baseParsed = parseSvgToVectorDocument(raw);
  const delaysStr = attr("data-scdraw-frame-delays");
  const delays = delaysStr
    ? delaysStr.split(",").map((n) => Number(n) || 83)
    : [];
  const fps = Number(attr("data-scdraw-fps")) || 12;
  const loopCount = Number(attr("data-scdraw-loop-count")) || 0;
  const loopMode = /** @type {AnimationLoopMode} */ (
    attr("data-scdraw-loop-mode") || "loop"
  );
  const name =
    attr("data-scdraw-name") || baseParsed.name || "Imported Animation";

  const anim = createAnimationDocument({
    mode: "vector",
    width: baseParsed.width,
    height: baseParsed.height,
    background: attr("data-scdraw-bg") || baseParsed.background || "#ffffff",
    fps,
    loopCount,
    loopMode,
    name,
  });

  // Extract cel frames if present
  const frameGroups = [
    ...raw.matchAll(
      /<g\b[^>]*data-scdraw-frame="(\d+)"[^>]*>([\s\S]*?)<\/g>(?=\s*(?:<g\b[^>]*data-scdraw-frame|<\/svg>))/gi,
    ),
  ];
  if (frameGroups.length > 0) {
    anim.frames = frameGroups.map((m, idx) => {
      const innerSvg = `<svg width="${baseParsed.width}" height="${baseParsed.height}">${m[2]}</svg>`;
      const doc = parseSvgToVectorDocument(innerSvg);
      return createAnimationFrame({
        name: `Frame ${idx + 1}`,
        delayMs: delays[idx] ?? Math.round(1000 / fps),
        mode: "vector",
        width: baseParsed.width,
        height: baseParsed.height,
        doc,
      });
    });
  } else if (delays.length > 1) {
    // Interpolated SVG: reconstruct keyframe count from delays metadata
    anim.frames = delays.map((d, idx) =>
      createAnimationFrame({
        name: `Frame ${idx + 1}`,
        delayMs: d,
        mode: "vector",
        width: baseParsed.width,
        height: baseParsed.height,
        doc: baseParsed,
      }),
    );
  } else {
    anim.frames[0] = createAnimationFrame({
      name: "Frame 1",
      delayMs: delays[0] ?? Math.round(1000 / fps),
      mode: "vector",
      width: baseParsed.width,
      height: baseParsed.height,
      doc: baseParsed,
    });
  }
  anim.trimStart = 0;
  anim.trimEnd = Math.max(0, anim.frames.length - 1);
  return anim;
}
