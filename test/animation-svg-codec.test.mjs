import test from "node:test";
import assert from "node:assert/strict";
import { serializeAnimatedVectorDocumentToSvg } from "../.agents/scripts/shadow-claw-draw-anim-svg/serialize-animated-vector-document-to-svg.js";
import { parseAnimatedSvgToAnimationDocument } from "../.agents/scripts/shadow-claw-draw-anim-svg/parse-animated-svg-to-animation-document.js";
import { createAnimationDocument } from "../.agents/scripts/shadow-claw-draw-animation/create-animation-document.js";
import { applyAnimationCommand } from "../.agents/scripts/shadow-claw-draw-animation/apply-animation-command.js";
import { normalizeVectorElement } from "../.agents/scripts/shadow-claw-draw-vector/normalize-vector-element.js";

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
