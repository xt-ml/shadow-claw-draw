import test from "node:test";
import assert from "node:assert/strict";
import { createStarPoints } from "../shadow-claw-draw-vector/create-star-points.js";
import { normalizeVectorElement } from "../shadow-claw-draw-vector/normalize-vector-element.js";
import { isSafeHref } from "./is-safe-href.js";
import { escapeXml } from "./escape-xml.js";
import { unescapeXml } from "./unescape-xml.js";
import { createVectorDocument } from "../shadow-claw-draw-vector/create-vector-document.js";
import { applyVectorCommand } from "../shadow-claw-draw-vector/apply-vector-command.js";
import { parseSvgPathData } from "../shadow-claw-draw-vector/parse-svg-path-data.js";
import { formatSvgPathData } from "../shadow-claw-draw-vector/format-svg-path-data.js";
import { serializeVectorDocumentToSvg } from "./serialize-vector-document-to-svg.js";
import { parseSvgToVectorDocument } from "./parse-svg-to-vector-document.js";

test("SVG Codec: parseSvgPathData & formatSvgPathData handle M/L/H/V/C/Q/Z (abs and rel)", () => {
  const cmds = parseSvgPathData(
    "M 10 20 l 30 0 h 10 v 20 c 10 0 10 20 0 20 q -10 10 -20 0 z",
  );
  assert.equal(cmds[0].cmd, "M");
  assert.deepEqual(cmds[0].values, [10, 20]);
  assert.equal(cmds[1].cmd, "L");
  assert.deepEqual(cmds[1].values, [40, 20]);
  assert.equal(cmds[2].cmd, "H");
  assert.deepEqual(cmds[2].values, [50]);
  assert.equal(cmds[3].cmd, "V");
  assert.deepEqual(cmds[3].values, [40]);
  assert.equal(cmds[4].cmd, "C");
  assert.deepEqual(cmds[4].values, [60, 40, 60, 60, 50, 60]);
  assert.equal(cmds[5].cmd, "Q");
  assert.deepEqual(cmds[5].values, [40, 70, 30, 60]);
  assert.equal(cmds[6].cmd, "Z");

  const formatted = formatSvgPathData(cmds);
  assert.ok(formatted.startsWith("M 10 20 L 40 20"));
  assert.ok(formatted.endsWith("Z"));
});

test("SVG Codec: round-trip serializeVectorDocumentToSvg -> parseSvgToVectorDocument", () => {
  let doc = createVectorDocument({
    width: 640,
    height: 480,
    background: "#0f172a",
    name: "Badge Design",
  });
  doc.defs.gradients.push({
    id: "grad_sky",
    type: "linear",
    x1: "0%",
    y1: "0%",
    x2: "100%",
    y2: "100%",
    stops: [
      { offset: "0%", color: "#38bdf8", opacity: 1 },
      { offset: "100%", color: "#6366f1", opacity: 1 },
    ],
  });

  doc = applyVectorCommand(doc, {
    type: "add_element",
    element: {
      type: "rect",
      x: 40,
      y: 40,
      width: 200,
      height: 120,
      rx: 12,
      fill: "url(#grad_sky)",
      stroke: "#ffffff",
      strokeWidth: 3,
    },
  }).doc;

  doc = applyVectorCommand(doc, {
    type: "add_element",
    element: {
      type: "ellipse",
      cx: 380,
      cy: 160,
      rx: 60,
      ry: 40,
      fill: "#f59e0b",
    },
  }).doc;

  doc = applyVectorCommand(doc, {
    type: "add_element",
    element: {
      type: "text",
      x: 50,
      y: 250,
      text: 'Vector <Draw> & "Escape" Test',
      fontSize: 22,
      fill: "#e2e8f0",
    },
  }).doc;

  doc = applyVectorCommand(doc, {
    type: "add_element",
    element: {
      type: "path",
      d: "M 50 320 C 120 260 220 380 300 320",
      stroke: "#4ade80",
      strokeWidth: 4,
      fill: "none",
    },
  }).doc;

  const svg = serializeVectorDocumentToSvg(doc);
  assert.ok(svg.includes('xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svg.includes('viewBox="0 0 640 480"'));
  assert.ok(svg.includes("<linearGradient"));
  assert.ok(svg.includes("Vector &lt;Draw&gt; &amp; &quot;Escape&quot; Test"));

  const parsed = parseSvgToVectorDocument(svg);
  assert.equal(parsed.width, 640);
  assert.equal(parsed.height, 480);
  assert.equal(parsed.defs.gradients.length, 1);
  assert.equal(parsed.layers.length, 1);
  assert.equal(parsed.layers[0].items.length, 4);
  assert.equal(parsed.layers[0].items[0].type, "rect");
  assert.equal(parsed.layers[0].items[0].rx, 12);
  assert.equal(parsed.layers[0].items[1].type, "ellipse");
  assert.equal(parsed.layers[0].items[2].type, "text");
  assert.equal(parsed.layers[0].items[2].text, 'Vector <Draw> & "Escape" Test');
  assert.equal(parsed.layers[0].items[3].type, "path");
});

test("SVG Codec: parseSvgToVectorDocument strips scripts, event handlers, and javascript: URIs", () => {
  const maliciousSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" onload="alert(1)">
      <script>alert('xss')</script>
      <rect x="10" y="10" width="80" height="80" fill="#38bdf8" onclick="evil()" />
      <image x="100" y="10" width="50" height="50" href="javascript:alert(2)" />
      <image x="100" y="70" width="50" height="50" href="data:image/png;base64,iVBORw0KGgo=" />
    </svg>
  `;

  const doc = parseSvgToVectorDocument(maliciousSvg);
  const items = doc.layers[0].items;
  assert.ok(items.every((el) => el.type !== "script"));
  assert.equal(items[0].type, "rect");
  assert.equal(items[0].onclick, undefined);
  // First image with javascript: href should have href stripped or element rejected
  const imgItems = items.filter((el) => el.type === "image");
  assert.ok(
    imgItems.every((img) => !String(img.href || "").startsWith("javascript:")),
  );
  assert.ok(
    imgItems.some((img) => String(img.href || "").startsWith("data:image/png")),
  );

  const reserialized = serializeVectorDocumentToSvg(doc);
  assert.doesNotMatch(reserialized, /<script/i);
  assert.doesNotMatch(reserialized, /onload=/i);
  assert.doesNotMatch(reserialized, /onclick=/i);
  assert.doesNotMatch(reserialized, /javascript:/i);
});

test("SVG Codec: parses all shape elements, gradients, transforms, and strips script tags", () => {
  const richSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150">
      <defs>
        <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#fff"/><stop offset="100%" stop-color="#000"/></linearGradient>
        <radialGradient id="g2" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#f00"/></radialGradient>
      </defs>
      <script>alert(1)</script>
      <g id="layer1" data-scdraw-layer="Layer 1" opacity="0.8" display="none" data-locked="true" style="mix-blend-mode:multiply">
        <rect x="1" y="2" width="30" height="20" rx="3" ry="3" transform="translate(5,6) rotate(10 15 12) scale(1.5 2)"/>
        <circle cx="50" cy="50" r="15"/>
        <ellipse cx="60" cy="60" rx="10" ry="5"/>
        <line x1="0" y1="0" x2="20" y2="20"/>
        <polygon points="0,0 10,0 5,10"/>
        <polyline points="0,0 10,10 20,0"/>
        <path d="M 0 0 L 10 10 Z"/>
        <text x="10" y="30" font-size="18">Hi &amp; Bye</text>
        <image x="0" y="0" width="10" height="10" href="data:image/png;base64,AAA"/>
        <g id="sub"><rect x="2" y="2" width="5" height="5"/></g>
      </g>
    </svg>`;
  const doc = parseSvgToVectorDocument(richSvg);
  assert.equal(doc.width, 200);
  assert.ok(doc.layers[0].items.length >= 9);
});

test("SVG Codec: full serialization with gradients, transforms, unsafe href filtering, and XML helpers", () => {
  assert.equal(isSafeHref("javascript:alert(1)"), false);
  assert.equal(isSafeHref("data:image/png;base64,AAA"), true);
  assert.equal(isSafeHref(""), false);
  assert.equal(escapeXml("<a&b>\"'"), "&lt;a&amp;b&gt;&quot;&apos;");
  assert.equal(unescapeXml("&lt;a&amp;b&gt;&quot;&apos;"), "<a&b>\"'");

  const doc = createVectorDocument({
    width: 200,
    height: 150,
    background: "#f0f0f0",
  });
  doc.defs.gradients = [
    {
      id: "lg1",
      type: "linear",
      x1: "0%",
      y1: "0%",
      x2: "100%",
      y2: "0%",
      stops: [
        { offset: "0%", color: "#fff", opacity: 1 },
        { offset: "100%", color: "#000", opacity: 0.5 },
      ],
    },
    {
      id: "rg1",
      type: "radial",
      cx: "50%",
      cy: "50%",
      r: "50%",
      stops: [{ offset: "0%", color: "#f00" }],
    },
  ];
  doc.layers[0].opacity = 0.8;
  doc.layers[0].blendMode = "multiply";
  doc.layers[0].locked = true;
  doc.layers[0].items.push(
    normalizeVectorElement({
      id: "r1",
      type: "rect",
      name: "Box",
      x: 10,
      y: 10,
      width: 50,
      height: 40,
      rx: 4,
      ry: 4,
      fill: "url(#lg1)",
      stroke: "#111",
      strokeWidth: 2,
      fillOpacity: 0.8,
      strokeOpacity: 0.7,
      strokeDasharray: "4 2",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      opacity: 0.9,
      visible: false,
      transform: { tx: 5, ty: 6, rotate: 45, scaleX: 1.5, scaleY: 0.5 },
    }),
    normalizeVectorElement({
      id: "l1",
      type: "line",
      x1: 0,
      y1: 0,
      x2: 20,
      y2: 20,
    }),
    normalizeVectorElement({
      id: "pl1",
      type: "polyline",
      points: [
        { x: 0, y: 0 },
        { x: 10, y: 20 },
      ],
    }),
    normalizeVectorElement({
      id: "st1",
      type: "star",
      points: createStarPoints(40, 40, 20, 10, 5),
    }),
    normalizeVectorElement({
      id: "im1",
      type: "image",
      x: 0,
      y: 0,
      width: 10,
      height: 10,
      href: "data:image/png;base64,AAA",
    }),
    normalizeVectorElement({
      id: "imBad",
      type: "image",
      x: 0,
      y: 0,
      width: 10,
      height: 10,
      href: "javascript:evil()",
    }),
    normalizeVectorElement({
      id: "g1",
      type: "group",
      children: [
        normalizeVectorElement({
          id: "gc",
          type: "circle",
          cx: 5,
          cy: 5,
          r: 4,
        }),
      ],
    }),
    { id: "unk", type: "unknown" },
  );

  const svg = serializeVectorDocumentToSvg(doc, {
    includeBackgroundRect: true,
  });
  assert.ok(svg.includes("<linearGradient"));
  assert.ok(svg.includes("<radialGradient"));
  assert.ok(svg.includes("stroke-dasharray"));
  assert.ok(svg.includes("rotate(45"));
  assert.ok(svg.includes("scale(1.5 0.5)"));
  assert.ok(!svg.includes("javascript:evil"));

  const parsed = parseSvgToVectorDocument(svg);
  assert.equal(parsed.width, 200);
  assert.ok(parsed.layers.length >= 1);
});

test("SVG Codec: parseSvgToVectorDocument handles empty SVG and throws without <svg>", () => {
  // parseSvgToVectorDocument with empty/invalid/viewBox fallback/nested groups
  const emptySvg = parseSvgToVectorDocument("<svg></svg>");
  assert.ok(emptySvg.width > 0);
  assert.throws(
    () => parseSvgToVectorDocument("<div>not svg</div>"),
    /No <svg>/,
  );
});

test("SVG Codec: serializes sparse document without layers array", () => {
  assert.ok(
    serializeVectorDocumentToSvg({ width: 100, height: 80 }).includes("<svg"),
  );
});

test("SVG Codec: parseSvgToVectorDocument validates non-empty string and handles sparse defs/transform", () => {
  // parseSvgToVectorDocument edge cases
  assert.throws(() => parseSvgToVectorDocument(""), /SVG|string/i);
  assert.throws(() => parseSvgToVectorDocument(null), /SVG|string/i);
  const edgeSvg = parseSvgToVectorDocument(
    '<svg><defs><linearGradient id="g"><stop/></linearGradient></defs><polygon points=""/><rect transform="translate(0) rotate(0)"/></svg>',
  );
  assert.equal(edgeSvg.width, 1024);
  assert.equal(edgeSvg.height, 768);
});
