/**
 * .agents/scripts/shadow-claw-draw-svg-codec/serialize-vector-document-to-svg.js
 */

/** @import { VectorDocument, VectorElement } from "../types.js" */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";
import { computeElementBBox } from "../shadow-claw-draw-vector/compute-element-bbox.js";
import { escapeXml } from "./escape-xml.js";
import { isSafeHref } from "./is-safe-href.js";

/**
 * Formats an SVG `transform` attribute string from a normalized vector element.
 * @param {VectorElement} el
 * @returns {string}
 */
function formatTransformAttr(el) {
  const t = el.transform;
  if (!t) return "";
  /** @type {string[]} */
  const parts = [];
  if (t.tx || t.ty) {
    parts.push(`translate(${roundNum(t.tx || 0)} ${roundNum(t.ty || 0)})`);
  }
  if (
    t.rotate ||
    (t.scaleX !== undefined && t.scaleX !== 1) ||
    (t.scaleY !== undefined && t.scaleY !== 1)
  ) {
    const b = computeElementBBox({
      ...el,
      transform: { tx: 0, ty: 0, rotate: 0, scaleX: 1, scaleY: 1 },
    });
    const cx = roundNum(b.x + b.width / 2);
    const cy = roundNum(b.y + b.height / 2);
    if (t.rotate) {
      parts.push(`rotate(${roundNum(t.rotate)} ${cx} ${cy})`);
    }
    if (
      (t.scaleX !== undefined && t.scaleX !== 1) ||
      (t.scaleY !== undefined && t.scaleY !== 1)
    ) {
      const sx = roundNum(t.scaleX ?? 1);
      const sy = roundNum(t.scaleY ?? 1);
      parts.push(
        `translate(${cx} ${cy}) scale(${sx} ${sy}) translate(${-cx} ${-cy})`,
      );
    }
  }
  return parts.join(" ");
}

/**
 * Formats shared presentation, visibility, and transform SVG attributes for an element.
 * @param {VectorElement} el
 * @returns {string}
 */
function formatCommonAttrs(el) {
  const attrs = [`id="${escapeXml(el.id)}"`];
  if (el.name) attrs.push(`data-name="${escapeXml(el.name)}"`);
  if (el.type !== "group" && el.type !== "image") {
    attrs.push(`fill="${escapeXml(el.fill ?? "none")}"`);
    attrs.push(`stroke="${escapeXml(el.stroke ?? "none")}"`);
    attrs.push(`stroke-width="${roundNum(el.strokeWidth ?? 0)}"`);
    if (el.fillOpacity !== undefined && el.fillOpacity !== 1) {
      attrs.push(`fill-opacity="${roundNum(el.fillOpacity)}"`);
    }
    if (el.strokeOpacity !== undefined && el.strokeOpacity !== 1) {
      attrs.push(`stroke-opacity="${roundNum(el.strokeOpacity)}"`);
    }
    if (el.strokeDasharray) {
      attrs.push(`stroke-dasharray="${escapeXml(el.strokeDasharray)}"`);
    }
    if (el.strokeLinecap && el.strokeLinecap !== "butt") {
      attrs.push(`stroke-linecap="${escapeXml(el.strokeLinecap)}"`);
    }
    if (el.strokeLinejoin && el.strokeLinejoin !== "miter") {
      attrs.push(`stroke-linejoin="${escapeXml(el.strokeLinejoin)}"`);
    }
  }
  if (el.opacity !== undefined && el.opacity !== 1) {
    attrs.push(`opacity="${roundNum(el.opacity)}"`);
  }
  if (el.visible === false) {
    attrs.push(`display="none"`);
  }
  const transform = formatTransformAttr(el);
  if (transform) {
    attrs.push(`transform="${escapeXml(transform)}"`);
  }
  return attrs.join(" ");
}

/**
 * Serializes a single vector element (and any nested group children) to an SVG tag string.
 * @param {VectorElement} el
 * @param {string} [indent="    "]
 * @returns {string}
 */
function serializeElement(el, indent = "    ") {
  const common = formatCommonAttrs(el);
  switch (el.type) {
    case "rect":
      return `${indent}<rect ${common} x="${roundNum(el.x)}" y="${roundNum(el.y)}" width="${roundNum(el.width)}" height="${roundNum(el.height)}"${el.rx ? ` rx="${roundNum(el.rx)}"` : ""}${el.ry ? ` ry="${roundNum(el.ry)}"` : ""} />`;
    case "ellipse":
      return `${indent}<ellipse ${common} cx="${roundNum(el.cx)}" cy="${roundNum(el.cy)}" rx="${roundNum(el.rx)}" ry="${roundNum(el.ry)}" />`;
    case "circle":
      return `${indent}<circle ${common} cx="${roundNum(el.cx)}" cy="${roundNum(el.cy)}" r="${roundNum(el.r)}" />`;
    case "line":
      return `${indent}<line ${common} x1="${roundNum(el.x1)}" y1="${roundNum(el.y1)}" x2="${roundNum(el.x2)}" y2="${roundNum(el.y2)}" />`;
    case "polygon":
    case "star": {
      const pts = (el.points || [])
        .map((p) => `${roundNum(p.x)},${roundNum(p.y)}`)
        .join(" ");
      return `${indent}<polygon ${common}${el.type === "star" ? ` data-shape="star"` : ""} points="${escapeXml(pts)}" />`;
    }
    case "polyline": {
      const pts = (el.points || [])
        .map((p) => `${roundNum(p.x)},${roundNum(p.y)}`)
        .join(" ");
      return `${indent}<polyline ${common} points="${escapeXml(pts)}" />`;
    }
    case "path":
      return `${indent}<path ${common} d="${escapeXml(el.d || "")}" />`;
    case "text":
      return `${indent}<text ${common} x="${roundNum(el.x)}" y="${roundNum(el.y)}" font-family="${escapeXml(el.fontFamily || "sans-serif")}" font-size="${roundNum(el.fontSize || 24)}" font-weight="${escapeXml(el.fontWeight || "600")}" text-anchor="${escapeXml(el.textAnchor || "start")}">${escapeXml(el.text || "")}</text>`;
    case "image": {
      const href = isSafeHref(el.href) ? el.href || "" : "";
      return `${indent}<image ${common} x="${roundNum(el.x)}" y="${roundNum(el.y)}" width="${roundNum(el.width)}" height="${roundNum(el.height)}" href="${escapeXml(href)}" preserveAspectRatio="${escapeXml(el.preserveAspectRatio || "xMidYMid meet")}" />`;
    }
    case "group": {
      const inner = (el.children || [])
        .map((c) => serializeElement(c, indent + "  "))
        .join("\n");
      return `${indent}<g ${common}>\n${inner}\n${indent}</g>`;
    }
    default:
      return "";
  }
}

/**
 * Serializes a full `VectorDocument` into a standalone SVG string.
 * @param {VectorDocument} doc
 * @param {{ includeBackgroundRect?: boolean }} [options]
 * @returns {string}
 */
export function serializeVectorDocumentToSvg(doc, options = {}) {
  const vb = doc.viewBox || {
    x: 0,
    y: 0,
    width: doc.width,
    height: doc.height,
  };
  const lines = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${roundNum(doc.width)}" height="${roundNum(doc.height)}" viewBox="${roundNum(vb.x)} ${roundNum(vb.y)} ${roundNum(vb.width)} ${roundNum(vb.height)}" data-scdraw-name="${escapeXml(doc.name || "Untitled Vector")}" data-scdraw-bg="${escapeXml(doc.background || "#ffffff")}">`,
  ];

  const gradients = doc.defs?.gradients || [];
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

  if (
    options.includeBackgroundRect &&
    doc.background &&
    doc.background !== "transparent"
  ) {
    lines.push(
      `  <rect data-scdraw-background="true" x="${roundNum(vb.x)}" y="${roundNum(vb.y)}" width="${roundNum(vb.width)}" height="${roundNum(vb.height)}" fill="${escapeXml(doc.background)}" />`,
    );
  }

  for (const layer of doc.layers || []) {
    const attrs = [
      `id="${escapeXml(layer.id)}"`,
      `data-scdraw-layer="${escapeXml(layer.name)}"`,
      layer.opacity !== 1 ? `opacity="${roundNum(layer.opacity)}"` : "",
      layer.visible === false ? `display="none"` : "",
      layer.locked ? `data-locked="true"` : "",
      layer.blendMode && layer.blendMode !== "normal"
        ? `style="mix-blend-mode:${escapeXml(layer.blendMode)}"`
        : "",
    ]
      .filter(Boolean)
      .join(" ");
    lines.push(`  <g ${attrs}>`);
    for (const item of layer.items || []) {
      const rendered = serializeElement(item, "    ");
      if (rendered) lines.push(rendered);
    }
    lines.push("  </g>");
  }

  lines.push("</svg>");
  return lines.join("\n");
}
