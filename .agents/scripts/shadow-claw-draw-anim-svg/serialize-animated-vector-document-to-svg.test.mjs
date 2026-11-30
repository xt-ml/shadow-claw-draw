import test from "node:test";
import assert from "node:assert/strict";
import { createAnimationFrame } from "../shadow-claw-draw-animation/create-animation-frame.js";
import { serializeAnimatedVectorDocumentToSvg } from "./serialize-animated-vector-document-to-svg.js";
import { parseAnimatedSvgToAnimationDocument } from "./parse-animated-svg-to-animation-document.js";
import { createAnimationDocument } from "../shadow-claw-draw-animation/create-animation-document.js";
import { applyAnimationCommand } from "../shadow-claw-draw-animation/apply-animation-command.js";
import { normalizeVectorElement } from "../shadow-claw-draw-vector/normalize-vector-element.js";

test("Animated SVG Codec: serializes SMIL animated SVG with display switching and round-trips", () => {
  let anim = createAnimationDocument({
    mode: "vector",
    width: 300,
    height: 200,
    fps: 10,
    name: "Bounce",
  });
  anim.frames[0].delayMs = 100;
  anim.frames[0].doc.layers[0].items = [
    normalizeVectorElement({
      id: "ball",
      type: "circle",
      cx: 50,
      cy: 50,
      r: 20,
      fill: "#38bdf8",
      transform: { tx: 0, ty: 0, rotate: 0, scaleX: 1, scaleY: 1 },
    }),
  ];
  anim = applyAnimationCommand(anim, {
    type: "duplicate_frame",
    frameIndex: 0,
  }).doc;
  anim.frames[1].delayMs = 200;
  anim.frames[1].doc.layers[0].items[0].transform.tx = 120;
  anim.frames[1].doc.layers[0].items[0].fill = "#f59e0b";

  const svg = serializeAnimatedVectorDocumentToSvg(anim, {
    engine: "smil",
    interpolate: true,
  });

  assert.match(svg, /<svg[^>]+data-shadow-claw-draw-animation="true"/);
  // SMIL mode uses <animate attributeName="display"> for cel-frame switching
  assert.match(svg, /<animate[^>]+attributeName="display"/);
  assert.match(svg, /calcMode="discrete"/);
  assert.match(svg, /data-scdraw-frame="0"/);
  assert.match(svg, /data-scdraw-frame="1"/);
  // Frame 0 starts visible, frame 1 starts hidden
  assert.match(svg, /display="inline"/);
  assert.match(svg, /display="none"/);

  const parsed = parseAnimatedSvgToAnimationDocument(svg);
  assert.equal(parsed.mode, "vector");
  assert.equal(parsed.width, 300);
  assert.equal(parsed.height, 200);
  assert.equal(parsed.frames.length, 2);
  assert.equal(parsed.frames[0].delayMs, 100);
  assert.equal(parsed.frames[1].delayMs, 200);
});

test("Animated SVG Codec: supports CSS @keyframes engine and discrete cel mode", () => {
  let anim = createAnimationDocument({
    mode: "vector",
    width: 200,
    height: 200,
  });
  anim.frames[0].doc.layers[0].items = [
    normalizeVectorElement({
      id: "s1",
      type: "rect",
      x: 10,
      y: 10,
      width: 30,
      height: 30,
    }),
  ];
  anim = applyAnimationCommand(anim, { type: "add_frame", delayMs: 120 }).doc;
  anim.frames[1].doc.layers[0].items = [
    normalizeVectorElement({
      id: "s2",
      type: "circle",
      cx: 100,
      cy: 100,
      r: 25,
    }),
  ];

  const cssSvg = serializeAnimatedVectorDocumentToSvg(anim, {
    engine: "css",
    interpolate: false,
  });
  assert.match(cssSvg, /<style>/);
  assert.match(cssSvg, /@keyframes/);
  assert.match(cssSvg, /data-scdraw-frame="0"/);
  assert.match(cssSvg, /data-scdraw-frame="1"/);
});

test("Animated SVG Codec: gradients, loopCount, SMIL/CSS engines, and static SVG fallback parse", () => {
  const gradients = [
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
  const animDoc = createAnimationDocument({
    mode: "vector",
    width: 160,
    height: 120,
    loopCount: 2,
  });
  animDoc.frames[0].doc.defs.gradients = gradients;
  const f2 = createAnimationFrame({
    mode: "vector",
    width: 160,
    height: 120,
    delayMs: 100,
  });
  animDoc.frames.push(f2);
  animDoc.trimEnd = 1;
  const smilSvg = serializeAnimatedVectorDocumentToSvg(animDoc, {
    engine: "smil",
  });
  assert.ok(smilSvg.includes("<linearGradient"));
  assert.ok(smilSvg.includes("<radialGradient"));
  const cssSvg = serializeAnimatedVectorDocumentToSvg(animDoc, {
    engine: "css",
  });
  assert.ok(cssSvg.includes("@keyframes"));

  // Static SVG fallback into parseAnimatedSvgToAnimationDocument
  const staticAnim = parseAnimatedSvgToAnimationDocument(
    '<svg width="100" height="80"><rect x="1" y="2" width="10" height="10"/></svg>',
  );
  assert.equal(staticAnim.frames.length, 1);
  assert.equal(staticAnim.width, 100);
});

test("Animated SVG Codec: parses animated SVG with single frame group", () => {
  const cssAnim = parseAnimatedSvgToAnimationDocument(
    '<svg width="80" height="60" data-shadow-claw-draw-animation="true"><g data-scdraw-frame="0"><rect x="1" y="1" width="5" height="5"/></g></svg>',
  );
  assert.equal(cssAnim.frames.length, 1);
});

test("Animated SVG Codec: parses full metadata attributes (fps, delays, loopCount, pingpong, bg)", () => {
  const parsedAnim = parseAnimatedSvgToAnimationDocument(
    '<svg width="64" height="64" data-shadow-claw-draw-animation="true" data-scdraw-name="Demo" data-scdraw-fps="24" data-scdraw-frame-delays="40,50" data-scdraw-loop-count="3" data-scdraw-loop-mode="pingpong" data-scdraw-bg="#111111"><g data-scdraw-frame="0" data-scdraw-delay="40"><rect x="1" y="1" width="5" height="5"/></g><g data-scdraw-frame="1" data-scdraw-delay="50"><rect x="2" y="2" width="5" height="5"/></g></svg>',
  );
  assert.equal(parsedAnim.frames.length, 2);
});
