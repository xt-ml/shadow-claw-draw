/**
 * .agents/scripts/shadow-claw-draw-svg-codec/parse-svg-to-vector-document.js
 */

/**
 * @import {
 *   BlendMode,
 *   Point2D,
 *   StrokeLinecap,
 *   StrokeLinejoin,
 *   VectorDocument,
 *   VectorElement,
 *   VectorTransform,
 * } from "../types.js"
 */

/**
 * Internal XML AST node produced by `parseXmlNodes`.
 * @typedef {object} XmlAstNode
 * @property {string} tag
 * @property {Record<string, string>} attrs
 * @property {XmlAstNode[]} children
 * @property {string} text
 */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { createUid } from "../shadow-claw-draw-schema/create-uid.js";
import { createVectorDocument } from "../shadow-claw-draw-vector/create-vector-document.js";
import { createVectorLayer } from "../shadow-claw-draw-vector/create-vector-layer.js";
import { normalizeVectorElement } from "../shadow-claw-draw-vector/normalize-vector-element.js";
import { unescapeXml } from "./unescape-xml.js";
import { isSafeHref } from "./is-safe-href.js";

/**
 * Parses sanitized SVG tag attributes and inline `style` declarations.
 * @param {string} attrString
 * @returns {Record<string, string>}
 */
function parseAttributes(attrString) {
  /** @type {Record<string, string>} */
  const attrs = {};
  const re = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m;
  while ((m = re.exec(attrString)) !== null) {
    const key = m[1];
    // Strip all inline event handlers (XSS prevention)
    if (/^on/i.test(key)) continue;
    attrs[key] = unescapeXml(m[2] !== undefined ? m[2] : m[3] || "");
  }
  // Parse safe CSS declarations inside `style` attribute
  if (attrs.style) {
    for (const decl of attrs.style.split(";")) {
      const colon = decl.indexOf(":");
      if (colon === -1) continue;
      const prop = decl.slice(0, colon).trim().toLowerCase();
      const val = decl.slice(colon + 1).trim();
      if (
        val &&
        !/expression|javascript:|url\s*\(\s*['"]?javascript:/i.test(val)
      ) {
        if (attrs[prop] === undefined) attrs[prop] = val;
      }
    }
  }
  return attrs;
}

/**
 * Parses an SVG `points` attribute string into `Point2D` coordinates.
 * @param {string | undefined} str
 * @returns {Point2D[]}
 */
function parsePointsList(str) {
  if (!str) return [];
  const nums = str.match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || [];
  /** @type {Point2D[]} */
  const pts = [];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    pts.push({ x: parseFloat(nums[i]) || 0, y: parseFloat(nums[i + 1]) || 0 });
  }
  return pts;
}

/**
 * Extracts translate and rotate components from an SVG `transform` string.
 * @param {string | undefined} str
 * @returns {VectorTransform}
 */
function parseTransformString(str) {
  /** @type {VectorTransform} */
  const t = { tx: 0, ty: 0, rotate: 0, scaleX: 1, scaleY: 1 };
  if (!str) return t;
  const tr = /translate\(\s*([-+\d.]+)(?:[\s,]+([-+\d.]+))?\s*\)/i.exec(str);
  if (tr) {
    t.tx = parseFloat(tr[1]) || 0;
    t.ty = parseFloat(tr[2]) || 0;
  }
  const rot = /rotate\(\s*([-+\d.]+)/i.exec(str);
  if (rot) t.rotate = parseFloat(rot[1]) || 0;
  return t;
}

/** @type {Set<string>} */
const BLOCKED_TAGS = new Set([
  "script",
  "foreignobject",
  "iframe",
  "object",
  "embed",
]);

/**
 * Tokenizes and parses an XML/SVG string into a lightweight AST while stripping active-content tags.
 * @param {string} xmlString
 * @returns {XmlAstNode}
 */
function parseXmlNodes(xmlString) {
  /** @type {XmlAstNode} */
  const root = { tag: "__root__", attrs: {}, children: [], text: "" };
  /** @type {XmlAstNode[]} */
  const stack = [root];
  const tokenRe =
    /<!--[\s\S]*?-->|<![\s\S]*?>|<\?[\s\S]*?\?>|<\/([a-zA-Z0-9_:-]+)\s*>|<([a-zA-Z0-9_:-]+)([^>]*?)(\/?)>/g;

  let lastIndex = 0;
  let match;
  let blockedDepth = 0;

  while ((match = tokenRe.exec(xmlString)) !== null) {
    if (match.index > lastIndex && blockedDepth === 0) {
      const txt = xmlString.slice(lastIndex, match.index);
      if (txt) stack[stack.length - 1].text += unescapeXml(txt);
    }
    lastIndex = tokenRe.lastIndex;

    if (match[1]) {
      // Closing tag
      const closeTag = match[1].toLowerCase();
      if (BLOCKED_TAGS.has(closeTag) && blockedDepth > 0) {
        blockedDepth--;
        continue;
      }
      if (blockedDepth === 0 && stack.length > 1) {
        for (let i = stack.length - 1; i >= 1; i--) {
          if (stack[i].tag === closeTag) {
            stack.length = i;
            break;
          }
        }
      }
      continue;
    }

    if (match[2]) {
      const tag = match[2].toLowerCase();
      const attrStr = match[3] || "";
      const selfClosing = Boolean(match[4]);

      if (BLOCKED_TAGS.has(tag)) {
        if (!selfClosing) blockedDepth++;
        continue;
      }
      if (blockedDepth > 0) continue;

      /** @type {XmlAstNode} */
      const node = {
        tag,
        attrs: parseAttributes(attrStr),
        children: [],
        text: "",
      };
      stack[stack.length - 1].children.push(node);
      if (!selfClosing) {
        stack.push(node);
      }
    }
  }

  return root;
}

/**
 * Converts a parsed XML AST node into a normalized `VectorElement`, or `null` if ignored/unsafe.
 * @param {XmlAstNode} node
 * @returns {VectorElement | null}
 */
function xmlNodeToElement(node) {
  const a = node.attrs || {};
  const base = {
    id: a.id || createUid("el"),
    name: a["data-name"] || undefined,
    fill: a.fill,
    stroke: a.stroke,
    strokeWidth:
      a["stroke-width"] !== undefined
        ? parseFloat(a["stroke-width"])
        : undefined,
    fillOpacity:
      a["fill-opacity"] !== undefined
        ? parseFloat(a["fill-opacity"])
        : undefined,
    strokeOpacity:
      a["stroke-opacity"] !== undefined
        ? parseFloat(a["stroke-opacity"])
        : undefined,
    strokeDasharray: a["stroke-dasharray"],
    strokeLinecap: /** @type {StrokeLinecap | undefined} */ (
      a["stroke-linecap"]
    ),
    strokeLinejoin: /** @type {StrokeLinejoin | undefined} */ (
      a["stroke-linejoin"]
    ),
    opacity: a.opacity !== undefined ? parseFloat(a.opacity) : undefined,
    visible: a.display === "none" ? false : true,
    transform: parseTransformString(a.transform),
  };

  switch (node.tag) {
    case "rect":
      if (a["data-scdraw-background"] === "true") return null;
      return normalizeVectorElement({
        ...base,
        type: "rect",
        x: parseFloat(a.x || "0"),
        y: parseFloat(a.y || "0"),
        width: parseFloat(a.width || "0"),
        height: parseFloat(a.height || "0"),
        rx: parseFloat(a.rx || "0"),
        ry: parseFloat(a.ry || a.rx || "0"),
      });
    case "ellipse":
      return normalizeVectorElement({
        ...base,
        type: "ellipse",
        cx: parseFloat(a.cx || "0"),
        cy: parseFloat(a.cy || "0"),
        rx: parseFloat(a.rx || "0"),
        ry: parseFloat(a.ry || "0"),
      });
    case "circle":
      return normalizeVectorElement({
        ...base,
        type: "circle",
        cx: parseFloat(a.cx || "0"),
        cy: parseFloat(a.cy || "0"),
        r: parseFloat(a.r || "0"),
      });
    case "line":
      return normalizeVectorElement({
        ...base,
        type: "line",
        x1: parseFloat(a.x1 || "0"),
        y1: parseFloat(a.y1 || "0"),
        x2: parseFloat(a.x2 || "0"),
        y2: parseFloat(a.y2 || "0"),
      });
    case "polygon": {
      const pts = parsePointsList(a.points);
      return normalizeVectorElement({
        ...base,
        type: a["data-shape"] === "star" ? "star" : "polygon",
        points: pts,
      });
    }
    case "polyline":
      return normalizeVectorElement({
        ...base,
        type: "polyline",
        points: parsePointsList(a.points),
      });
    case "path":
      return normalizeVectorElement({
        ...base,
        type: "path",
        d: a.d || "",
      });
    case "text":
      return normalizeVectorElement({
        ...base,
        type: "text",
        x: parseFloat(a.x || "0"),
        y: parseFloat(a.y || "0"),
        text: (node.text || "").trim(),
        fontFamily: a["font-family"] || "sans-serif",
        fontSize: parseFloat(a["font-size"] || "24"),
        fontWeight: a["font-weight"] || "600",
        textAnchor: a["text-anchor"] || "start",
      });
    case "image": {
      const rawHref = a.href || a["xlink:href"] || "";
      if (!isSafeHref(rawHref)) return null;
      return normalizeVectorElement({
        ...base,
        type: "image",
        x: parseFloat(a.x || "0"),
        y: parseFloat(a.y || "0"),
        width: parseFloat(a.width || "100"),
        height: parseFloat(a.height || "100"),
        href: rawHref,
        preserveAspectRatio: a.preserveAspectRatio || "xMidYMid meet",
      });
    }
    case "g": {
      const children = /** @type {VectorElement[]} */ (
        node.children.map(xmlNodeToElement).filter(Boolean)
      );
      return normalizeVectorElement({
        ...base,
        type: "group",
        children,
      });
    }
    default:
      return null;
  }
}

/**
 * Parses an SVG markup string into a normalized `VectorDocument`.
 * @param {string} svgString
 * @returns {VectorDocument}
 */
export function parseSvgToVectorDocument(svgString) {
  if (!svgString || typeof svgString !== "string") {
    throw new Error("parseSvgToVectorDocument requires an SVG string.");
  }

  const ast = parseXmlNodes(svgString);
  const svgNode = ast.children.find((c) => c.tag === "svg");
  if (!svgNode) {
    throw new Error("No <svg> root element found.");
  }

  const sa = svgNode.attrs || {};
  let vb = { x: 0, y: 0, width: 1024, height: 768 };
  if (sa.viewBox) {
    const nums = sa.viewBox
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (nums.length >= 4 && nums.every(Number.isFinite)) {
      vb = { x: nums[0], y: nums[1], width: nums[2], height: nums[3] };
    }
  }
  const width = parseFloat(sa.width || "") || vb.width || 1024;
  const height = parseFloat(sa.height || "") || vb.height || 768;
  if (!sa.viewBox) {
    vb = { x: 0, y: 0, width, height };
  }

  const doc = createVectorDocument({
    width,
    height,
    background: sa["data-scdraw-bg"] || "#ffffff",
    name: sa["data-scdraw-name"] || "Imported SVG",
  });
  doc.viewBox = vb;
  doc.layers = [];

  /** @type {VectorElement[]} */
  const looseItems = [];
  for (const child of svgNode.children) {
    if (child.tag === "defs") {
      for (const defChild of child.children) {
        if (
          defChild.tag === "lineargradient" ||
          defChild.tag === "radialgradient"
        ) {
          const ga = defChild.attrs || {};
          doc.defs.gradients.push({
            id: ga.id || createUid("grad"),
            type: defChild.tag === "radialgradient" ? "radial" : "linear",
            x1: ga.x1 || "0%",
            y1: ga.y1 || "0%",
            x2: ga.x2 || "100%",
            y2: ga.y2 || "0%",
            cx: ga.cx || "50%",
            cy: ga.cy || "50%",
            r: ga.r || "50%",
            stops: defChild.children
              .filter((s) => s.tag === "stop")
              .map((s) => ({
                offset: s.attrs.offset || "0%",
                color: s.attrs["stop-color"] || "#000000",
                opacity:
                  s.attrs["stop-opacity"] !== undefined
                    ? clamp(parseFloat(s.attrs["stop-opacity"]), 0, 1)
                    : 1,
              })),
          });
        }
      }
      continue;
    }

    if (
      child.tag === "g" &&
      (child.attrs["data-scdraw-layer"] || child.children.length >= 0)
    ) {
      const layer = createVectorLayer({
        id: child.attrs.id || createUid("layer"),
        name:
          child.attrs["data-scdraw-layer"] ||
          child.attrs["data-name"] ||
          `Layer ${doc.layers.length + 1}`,
        visible: child.attrs.display === "none" ? false : true,
        locked: child.attrs["data-locked"] === "true",
        opacity:
          child.attrs.opacity !== undefined
            ? parseFloat(child.attrs.opacity)
            : 1,
        blendMode: /** @type {BlendMode} */ (
          child.attrs["mix-blend-mode"] || "normal"
        ),
        items: /** @type {VectorElement[]} */ (
          child.children.map(xmlNodeToElement).filter(Boolean)
        ),
      });
      doc.layers.push(layer);
    } else {
      const el = xmlNodeToElement(child);
      if (el) looseItems.push(el);
    }
  }

  if (looseItems.length > 0) {
    if (doc.layers.length === 0) {
      doc.layers.push(
        createVectorLayer({
          id: "layer_1",
          name: "Layer 1",
          items: looseItems,
        }),
      );
    } else {
      doc.layers[0].items.unshift(...looseItems);
    }
  }

  if (doc.layers.length === 0) {
    doc.layers.push(createVectorLayer({ id: "layer_1", name: "Layer 1" }));
  }

  return doc;
}
