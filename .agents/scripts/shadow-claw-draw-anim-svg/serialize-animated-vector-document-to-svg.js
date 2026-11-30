/**
 * .agents/scripts/shadow-claw-draw-anim-svg/serialize-animated-vector-document-to-svg.js
 */

/**
 * @import {
 *   AnimatedSvgSerializeOptions,
 *   AnimationDocument,
 *   AnimationFrame,
 *   VectorDocument,
 *   VectorElement,
 * } from "../types.js"
 */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";
import { escapeXml } from "../shadow-claw-draw-svg-codec/escape-xml.js";
import { serializeVectorDocumentToSvg } from "../shadow-claw-draw-svg-codec/serialize-vector-document-to-svg.js";
import { computePlaybackSequence } from "../shadow-claw-draw-animation/compute-playback-sequence.js";
import { computeElementBBox } from "../shadow-claw-draw-vector/compute-element-bbox.js";
import { findAllElements } from "../shadow-claw-draw-vector/find-all-elements.js";

/**
 * Computes SMIL normalized `keyTimes` breakpoints across the trimmed playback sequence.
 * @param {number[]} seq
 * @param {AnimationFrame[]} frames
 * @returns {{ totalMs: number, durations: number[], keyTimes: number[] }}
 */
function buildKeyTimes(seq, frames) {
  const durations = seq.map((idx) => Math.max(10, frames[idx]?.delayMs ?? 83));
  const totalMs = durations.reduce((a, b) => a + b, 0);
  const times = [0];
  let acc = 0;
  for (let i = 0; i < durations.length - 1; i++) {
    acc += durations[i];
    times.push(roundNum(acc / totalMs, 4));
  }
  if (seq.length > 1) times.push(1);
  return { totalMs, durations, keyTimes: times };
}

/**
 * Serializes a single frame's vector document into indented SVG body lines without outer wrapper tags.
 * @param {VectorDocument} doc
 * @param {string} [indent="    "]
 * @returns {string[]}
 */
function formatStaticBodyLines(doc, indent = "    ") {
  const raw = serializeVectorDocumentToSvg(doc, {
    includeBackgroundRect: false,
  });
  const lines = raw.split("\n");
  // Strip outer <svg> and </svg> and <defs>...</defs> (handled at root)
  /** @type {string[]} */
  const out = [];
  let inDefs = false;
  for (let i = 1; i < lines.length - 1; i++) {
    const line = lines[i];
    if (line.trim().startsWith("<defs>")) {
      inDefs = true;
      continue;
    }
    if (line.trim().startsWith("</defs>")) {
      inDefs = false;
      continue;
    }
    if (!inDefs) out.push(`${indent}${line.trimStart()}`);
  }
  return out;
}

/**
 * Renders an element with SMIL `<animate>` / `<animateTransform>` keyframes across samples.
 * @param {VectorElement} elFirst
 * @param {VectorElement[]} elementSamples
 * @param {number[]} keyTimes
 * @param {number} totalSec
 * @param {string} repeatCount
 * @param {string} indent
 * @returns {string}
 */
function renderInterpolatedSmilElement(
  elFirst,
  elementSamples,
  keyTimes,
  totalSec,
  repeatCount,
  indent,
) {
  // Serialize base element with no inner children from serializeVectorDocumentToSvg
  /** @type {VectorDocument} */
  const tmpDoc = {
    schemaVersion: 1,
    name: "tmp",
    width: 100,
    height: 100,
    background: "transparent",
    viewBox: { x: 0, y: 0, width: 100, height: 100 },
    defs: { gradients: [] },
    layers: [
      {
        id: "tmp",
        name: "tmp",
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: "normal",
        items: [elFirst],
      },
    ],
  };
  const svgStr = serializeVectorDocumentToSvg(tmpDoc, {
    includeBackgroundRect: false,
  });
  const innerLines = svgStr
    .split("\n")
    .filter(
      (l) =>
        !l.startsWith("<svg") &&
        !l.startsWith("</svg") &&
        !l.trim().startsWith('<g id="tmp"') &&
        l.trim() !== "</g>",
    );
  const baseTag = innerLines.join("\n").trim();
  if (!baseTag) return "";

  /** @type {string[]} */
  const anims = [];
  const ktStr = keyTimes.join(";");
  const repeatAttr = `repeatCount="${repeatCount}"`;
  const durAttr = `dur="${roundNum(totalSec, 3)}s"`;

  // Ensure end value repeats at t=1 for smooth loop keyTimes alignment
  const padSamples = [
    ...elementSamples,
    elementSamples[elementSamples.length - 1],
  ];

  const txVals = padSamples.map(
    (e) =>
      `${roundNum(e.transform?.tx || 0)} ${roundNum(e.transform?.ty || 0)}`,
  );
  if (new Set(txVals).size > 1) {
    anims.push(
      `${indent}  <animateTransform attributeName="transform" type="translate" additive="sum" values="${txVals.join(";")}" keyTimes="${ktStr}" ${durAttr} ${repeatAttr} />`,
    );
  }

  const rotVals = padSamples.map((e) => {
    const b = computeElementBBox({
      ...e,
      transform: { tx: 0, ty: 0, rotate: 0, scaleX: 1, scaleY: 1 },
    });
    const cx = roundNum(b.x + b.width / 2);
    const cy = roundNum(b.y + b.height / 2);
    return `${roundNum(e.transform?.rotate || 0)} ${cx} ${cy}`;
  });
  if (new Set(rotVals.map((v) => v.split(" ")[0])).size > 1) {
    anims.push(
      `${indent}  <animateTransform attributeName="transform" type="rotate" additive="sum" values="${rotVals.join(";")}" keyTimes="${ktStr}" ${durAttr} ${repeatAttr} />`,
    );
  }

  const fillVals = padSamples.map((e) => escapeXml(e.fill ?? "none"));
  if (new Set(fillVals).size > 1) {
    anims.push(
      `${indent}  <animate attributeName="fill" values="${fillVals.join(";")}" keyTimes="${ktStr}" ${durAttr} ${repeatAttr} />`,
    );
  }

  const opVals = padSamples.map((e) => String(roundNum(e.opacity ?? 1)));
  if (new Set(opVals).size > 1) {
    anims.push(
      `${indent}  <animate attributeName="opacity" values="${opVals.join(";")}" keyTimes="${ktStr}" ${durAttr} ${repeatAttr} />`,
    );
  }

  /** @type {Array<"x" | "y" | "width" | "height" | "cx" | "cy" | "r" | "rx" | "ry">} */
  const numericAttrs = [
    "x",
    "y",
    "width",
    "height",
    "cx",
    "cy",
    "r",
    "rx",
    "ry",
  ];
  for (const attr of numericAttrs) {
    const firstVal = elFirst[attr];
    if (typeof firstVal === "number") {
      const vals = padSamples.map((e) => String(roundNum(e[attr] ?? firstVal)));
      if (new Set(vals).size > 1) {
        anims.push(
          `${indent}  <animate attributeName="${attr}" values="${vals.join(";")}" keyTimes="${ktStr}" ${durAttr} ${repeatAttr} />`,
        );
      }
    }
  }

  if (anims.length === 0) {
    return `${indent}${baseTag}`;
  }
  if (baseTag.endsWith("/>")) {
    const open = baseTag.slice(0, -2).trimEnd();
    const tagName = open.slice(1).split(/[\s>]/)[0];
    return `${indent}${open}>\n${anims.join("\n")}\n${indent}</${tagName}>`;
  }
  return `${indent}${baseTag}`;
}

/**
 * Serialize a Vector AnimationDocument into a self-contained Animated SVG string.
 * @param {AnimationDocument} animDoc
 * @param {AnimatedSvgSerializeOptions} [options]
 * @returns {string}
 */
export function serializeAnimatedVectorDocumentToSvg(
  animDoc,
  {
    engine = "smil",
    interpolate: _interpolate = true,
    includeBackgroundRect = true,
  } = {},
) {
  const seq = computePlaybackSequence(animDoc);
  const { totalMs, durations, keyTimes } = buildKeyTimes(seq, animDoc.frames);
  const totalSec = Math.max(0.02, totalMs / 1000);
  const repeatCount =
    animDoc.loopCount === 0
      ? "indefinite"
      : String(Math.max(1, animDoc.loopCount));

  const delaysAttr = seq.map((i) => animDoc.frames[i].delayMs).join(",");
  const lines = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${roundNum(animDoc.width)}" height="${roundNum(animDoc.height)}" viewBox="0 0 ${roundNum(animDoc.width)} ${roundNum(animDoc.height)}" data-shadow-claw-draw-animation="true" data-scdraw-name="${escapeXml(animDoc.name)}" data-scdraw-fps="${roundNum(animDoc.fps)}" data-scdraw-frame-delays="${escapeXml(delaysAttr)}" data-scdraw-loop-count="${animDoc.loopCount}" data-scdraw-loop-mode="${escapeXml(animDoc.loopMode)}" data-scdraw-bg="${escapeXml(animDoc.background)}">`,
  ];

  const firstFrameDoc = /** @type {VectorDocument | undefined} */ (
    animDoc.frames[seq[0]]?.doc
  );
  const gradients = firstFrameDoc?.defs?.gradients || [];
  if (gradients.length > 0) {
    lines.push("  <defs>");
    for (const g of gradients) {
      if (g.type === "radial") {
        lines.push(
          `    <radialGradient id="${escapeXml(g.id)}" cx="${escapeXml(g.cx || "50%")}" cy="${escapeXml(g.cy || "50%")}" r="${escapeXml(g.r || "50%")}">`,
        );
      } else {
        lines.push(
          `    <linearGradient id="${escapeXml(g.id)}" x1="${escapeXml(g.x1 || "0%")}" y1="${escapeXml(g.y1 || "0%")}" x2="${escapeXml(g.x2 || "100%")}" y2="${escapeXml(g.y2 || "0%")}">`,
        );
      }
      for (const stop of g.stops || []) {
        lines.push(
          `      <stop offset="${escapeXml(stop.offset)}" stop-color="${escapeXml(stop.color)}" stop-opacity="${roundNum(stop.opacity ?? 1)}" />`,
        );
      }
      lines.push(
        g.type === "radial" ? "    </radialGradient>" : "    </linearGradient>",
      );
    }
    lines.push("  </defs>");
  }

  const useCss = engine === "css";
  // SMIL property-interpolation only activates when matching IDs exist AND
  // the user explicitly opts in to true tween interpolation. For standard
  // cel-frame animations we always use <animate attributeName="display"> so
  // every frame's artwork is visible for the right duration regardless of
  // whether element IDs happen to match across frames.
  const canInterp = false; // reserved for future true-tween SMIL mode

  if (useCss) {
    lines.push("  <style>");
    let acc = 0;
    for (let sIdx = 0; sIdx < seq.length; sIdx++) {
      const startPct = roundNum((acc / totalMs) * 100, 3);
      acc += durations[sIdx];
      const endPct = roundNum((acc / totalMs) * 100, 3);
      const kfName = `scdraw_f_${sIdx}`;
      lines.push(`    @keyframes ${kfName} {`);
      if (startPct > 0)
        lines.push(
          `      0%, ${roundNum(Math.max(0, startPct - 0.001), 3)}% { opacity: 0; }`,
        );
      lines.push(
        `      ${startPct}%, ${roundNum(Math.max(startPct, endPct - 0.001), 3)}% { opacity: 1; }`,
      );
      if (endPct < 100) lines.push(`      ${endPct}%, 100% { opacity: 0; }`);
      lines.push(`    }`);
      const iter =
        animDoc.loopCount === 0
          ? "infinite"
          : String(Math.max(1, animDoc.loopCount));
      lines.push(
        `    [data-scdraw-frame="${sIdx}"] { animation: ${kfName} ${roundNum(totalSec, 3)}s step-end ${iter}; }`,
      );
    }
    lines.push("  </style>");
  }

  if (
    includeBackgroundRect &&
    animDoc.background &&
    animDoc.background !== "transparent"
  ) {
    lines.push(
      `  <rect data-scdraw-background="true" x="0" y="0" width="${roundNum(animDoc.width)}" height="${roundNum(animDoc.height)}" fill="${escapeXml(animDoc.background)}" />`,
    );
  }

  if (canInterp) {
    const baseDoc = /** @type {VectorDocument} */ (animDoc.frames[seq[0]].doc);
    const mapsByStep = seq.map((frameIdx) => {
      /** @type {Map<string, VectorElement>} */
      const map = new Map();
      for (const el of findAllElements(
        /** @type {VectorDocument} */ (animDoc.frames[frameIdx].doc),
      )) {
        map.set(el.id, el);
      }
      return map;
    });

    for (const layer of baseDoc.layers || []) {
      lines.push(
        `  <g id="${escapeXml(layer.id)}" data-scdraw-layer="${escapeXml(layer.name)}">`,
      );
      for (const el of layer.items || []) {
        const samples = mapsByStep.map((m) => m.get(el.id) || el);
        const rendered = renderInterpolatedSmilElement(
          el,
          samples,
          keyTimes,
          totalSec,
          repeatCount,
          "    ",
        );
        if (rendered) lines.push(rendered);
      }
      lines.push("  </g>");
    }
  } else {
    // Cel frame groups.
    for (let sIdx = 0; sIdx < seq.length; sIdx++) {
      const frame = animDoc.frames[seq[sIdx]];
      const isFirst = sIdx === 0;
      const initAttr = useCss
        ? `opacity="${isFirst ? "1" : "0"}"`
        : `display="${isFirst ? "inline" : "none"}"`;
      lines.push(
        `  <g data-scdraw-frame="${sIdx}" data-scdraw-delay="${frame.delayMs}" ${initAttr}>`,
      );
      if (seq.length > 1 && !useCss) {
        const vals = seq.map((_, i) => (i === sIdx ? "inline" : "none"));
        vals.push(vals[vals.length - 1]);
        lines.push(
          `    <animate attributeName="display" begin="0s" values="${vals.join(";")}" keyTimes="${keyTimes.join(";")}" calcMode="discrete" dur="${roundNum(totalSec, 3)}s" repeatCount="${repeatCount}" fill="freeze" />`,
        );
      }
      lines.push(
        ...formatStaticBodyLines(
          /** @type {VectorDocument} */ (frame.doc),
          "    ",
        ),
      );
      lines.push("  </g>");
    }
  }

  lines.push("</svg>");
  return lines.join("\n");
}
