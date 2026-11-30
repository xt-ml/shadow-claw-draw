import test from "node:test";
import { cubicSegmentsToNodes } from "./cubic-segments-to-nodes.js";
import assert from "node:assert/strict";
import { nodesToCubicSegments } from "./nodes-to-cubic-segments.js";
import { evaluateEasing } from "./evaluate-easing.js";
import { interpolateColor } from "./interpolate-color.js";
import { subdivideCubicBezier } from "./subdivide-cubic-bezier.js";
import { alignCubicPaths } from "./align-cubic-paths.js";
import { sampleTrajectoryPath } from "./sample-trajectory-path.js";
import { interpolateVectorElement } from "./interpolate-vector-element.js";
import { interpolateVectorDocuments } from "./interpolate-vector-documents.js";
import { createVectorDocument } from "../shadow-claw-draw-vector/create-vector-document.js";
import { normalizeVectorElement } from "../shadow-claw-draw-vector/normalize-vector-element.js";

test("Tween: evaluateEasing honors endpoints and monotonicity", () => {
  for (const easing of [
    "linear",
    "ease-in",
    "ease-out",
    "ease-in-out",
    "step",
  ]) {
    assert.equal(evaluateEasing(0, easing), 0);
    assert.equal(evaluateEasing(1, easing), 1);
  }
  assert.equal(evaluateEasing(0.5, "linear"), 0.5);
  assert.ok(evaluateEasing(0.5, "ease-in") < 0.5);
  assert.ok(evaluateEasing(0.5, "ease-out") > 0.5);
  assert.equal(evaluateEasing(0.9, "step"), 0);
});

test("Tween: interpolateColor blends hex colors accurately", () => {
  assert.equal(interpolateColor("#000000", "#ffffff", 0), "#000000");
  assert.equal(interpolateColor("#000000", "#ffffff", 1), "#ffffff");
  const mid = interpolateColor("#000000", "#fe0000", 0.5);
  assert.equal(mid, "#7f0000");
});

test("Tween: subdivideCubicBezier splits curve cleanly and alignCubicPaths matches segment counts", () => {
  const [left, right] = subdivideCubicBezier(
    { x: 0, y: 0 },
    { x: 0, y: 100 },
    { x: 100, y: 100 },
    { x: 100, y: 0 },
    0.5,
  );
  assert.equal(left.p0.x, 0);
  assert.equal(right.p3.x, 100);
  assert.ok(Math.abs(left.p3.x - 50) < 1e-6);
  assert.equal(left.p3.x, right.p0.x);
  assert.equal(left.p3.y, right.p0.y);

  // Path A has 2 nodes (1 segment), Path B has 4 nodes (3 segments)
  const nodesA = [
    { x: 0, y: 0, type: "corner" },
    { x: 100, y: 0, type: "corner" },
  ];
  const nodesB = [
    { x: 0, y: 0, type: "corner" },
    { x: 30, y: 40, type: "corner" },
    { x: 70, y: 40, type: "corner" },
    { x: 100, y: 0, type: "corner" },
  ];
  const aligned = alignCubicPaths(nodesA, false, nodesB, false);
  assert.equal(aligned.segmentsA.length, aligned.segmentsB.length);
  assert.ok(aligned.segmentsA.length >= 3);
});

test("Tween: sampleTrajectoryPath supports equidistant arc-length motion", () => {
  const ptStart = sampleTrajectoryPath("M 0 0 L 100 0 L 100 100", 0, true);
  const ptMid = sampleTrajectoryPath("M 0 0 L 100 0 L 100 100", 0.5, true);
  const ptEnd = sampleTrajectoryPath("M 0 0 L 100 0 L 100 100", 1, true);
  assert.ok(Math.abs(ptStart.x) < 1 && Math.abs(ptStart.y) < 1);
  assert.ok(Math.abs(ptMid.x - 100) < 2 && Math.abs(ptMid.y) < 2);
  assert.ok(Math.abs(ptEnd.x - 100) < 1 && Math.abs(ptEnd.y - 100) < 1);
});

test("Tween: interpolateVectorDocuments tweens transforms, geometry, colors, and path morphs", () => {
  const docA = createVectorDocument({ width: 400, height: 300 });
  const docB = createVectorDocument({ width: 400, height: 300 });
  docA.layers[0].items = [
    normalizeVectorElement({
      id: "box1",
      type: "rect",
      x: 10,
      y: 20,
      width: 40,
      height: 40,
      fill: "#000000",
      transform: { tx: 0, ty: 0, rotate: 0, scaleX: 1, scaleY: 1 },
    }),
    normalizeVectorElement({
      id: "morph1",
      type: "path",
      d: "M 0 0 L 100 0",
    }),
  ];
  docB.layers[0].items = [
    normalizeVectorElement({
      id: "box1",
      type: "rect",
      x: 110,
      y: 20,
      width: 80,
      height: 40,
      fill: "#fe0000",
      transform: { tx: 50, ty: 100, rotate: 90, scaleX: 2, scaleY: 2 },
    }),
    normalizeVectorElement({
      id: "morph1",
      type: "path",
      d: "M 0 0 L 50 50 L 100 0",
    }),
  ];

  const midDoc = interpolateVectorDocuments(docA, docB, 0.5, {
    easing: "linear",
  });
  const boxMid = midDoc.layers[0].items[0];
  assert.equal(boxMid.x, 60);
  assert.equal(boxMid.width, 60);
  assert.equal(boxMid.fill, "#7f0000");
  assert.equal(boxMid.transform.tx, 25);
  assert.equal(boxMid.transform.rotate, 45);
  assert.equal(boxMid.transform.scaleX, 1.5);

  const morphMid = midDoc.layers[0].items[1];
  assert.ok(morphMid.d.length > 5);
  assert.ok(Array.isArray(morphMid.nodes) && morphMid.nodes.length >= 3);
});

test("Tween: edge cases including color none/hex, polygon/group interpolation, and unmatched elements", () => {
  assert.equal(interpolateColor("none", "#ff0000", 0.2), "none");
  assert.equal(interpolateColor("none", "#ff0000", 0.8), "#ff0000");
  assert.equal(interpolateColor("#0f0", "#00f", 0.5).startsWith("#"), true);
  assert.deepEqual(nodesToCubicSegments([], false), []);
  assert.deepEqual(sampleTrajectoryPath("", 0.5), { x: 0, y: 0 });

  const polyA = normalizeVectorElement({
    id: "p",
    type: "polygon",
    points: [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
    ],
  });
  const polyB = normalizeVectorElement({
    id: "p",
    type: "polygon",
    points: [
      { x: 10, y: 10 },
      { x: 20, y: 10 },
      { x: 20, y: 20 },
    ],
  });
  const polyMid = interpolateVectorElement(polyA, polyB, 0.5);
  assert.equal(polyMid.points[0].x, 5);

  const grpA = normalizeVectorElement({
    id: "g",
    type: "group",
    children: [
      normalizeVectorElement({
        id: "c1",
        type: "rect",
        x: 0,
        y: 0,
        width: 10,
        height: 10,
      }),
      normalizeVectorElement({
        id: "c2",
        type: "rect",
        x: 5,
        y: 5,
        width: 10,
        height: 10,
      }),
    ],
  });
  const grpB = normalizeVectorElement({
    id: "g",
    type: "group",
    children: [
      normalizeVectorElement({
        id: "c1",
        type: "rect",
        x: 20,
        y: 20,
        width: 20,
        height: 20,
      }),
    ],
  });
  const grpMid = interpolateVectorElement(grpA, grpB, 0.5);
  assert.equal(grpMid.children.length, 2);
  assert.equal(interpolateVectorElement(null, polyB, 0.5).id, "p");
  assert.equal(interpolateVectorElement(polyA, null, 0.5).id, "p");

  // interpolateVectorDocuments with unmatched elements
  const dA = createVectorDocument({ width: 100, height: 100 });
  const dB = createVectorDocument({ width: 100, height: 100 });
  dA.layers[0].items.push(
    normalizeVectorElement({
      id: "onlyA",
      type: "rect",
      x: 0,
      y: 0,
      width: 10,
      height: 10,
    }),
  );
  dB.layers[0].items.push(
    normalizeVectorElement({
      id: "onlyB",
      type: "rect",
      x: 10,
      y: 10,
      width: 10,
      height: 10,
    }),
  );
  const dMid = interpolateVectorDocuments(dA, dB, 0.5);
  assert.equal(dMid.layers[0].items.length, 2);
});

test("Tween: interpolateVectorElement and interpolateVectorDocuments handle sparse and omitted properties", () => {
  const emptyDoc = createVectorDocument({ width: 100, height: 100 });
  const sparseA = { id: "s1", type: "rect" };
  const sparseB = { id: "s1", type: "rect" };
  assert.equal(interpolateVectorElement(sparseA, sparseB, 0).id, "s1");
  assert.equal(
    interpolateVectorElement(sparseA, sparseB, 1, {
      trajectoryOffset: { x: 5, y: 5 },
    }).transform.tx,
    5,
  );
  assert.ok(interpolateVectorDocuments(emptyDoc, emptyDoc, 0.5));
});

test("Tween: interpolateVectorDocuments follows quadratic/linear trajectoryPath", () => {
  // interpolateVectorDocuments with mismatched layers & trajectoryPath
  const d1 = createVectorDocument({ width: 100, height: 100 });
  const d2 = createVectorDocument({ width: 100, height: 100 });
  d1.layers[0].items.push(
    normalizeVectorElement({
      id: "e1",
      type: "rect",
      x: 0,
      y: 0,
      width: 10,
      height: 10,
    }),
  );
  d2.layers[0].items.push(
    normalizeVectorElement({
      id: "e1",
      type: "rect",
      x: 50,
      y: 50,
      width: 20,
      height: 20,
    }),
  );
  const interp = interpolateVectorDocuments(d1, d2, 0.5, {
    trajectoryPath: "M 0 0 L 20 20",
  });
  assert.equal(interp.layers[0].items.length, 1);
});

test("Tween: extra target layer, single-node cubic conversion, and trajectory endpoints", () => {
  const vd1 = createVectorDocument({ width: 100, height: 100 });
  const vd2 = createVectorDocument({ width: 100, height: 100 });
  vd2.layers.push({
    id: "extra",
    name: "Extra",
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: "normal",
    items: [],
  });
  assert.ok(interpolateVectorDocuments(vd1, vd2, 0).layers.length >= 1);
  assert.ok(interpolateVectorDocuments(vd1, vd2, 1).layers.length >= 1);
  assert.equal(
    nodesToCubicSegments(
      [{ x: 0, y: 0, handleIn: null, handleOut: null }],
      false,
    ).length,
    1,
  );
  assert.deepEqual(cubicSegmentsToNodes([], false), []);
  assert.ok(sampleTrajectoryPath("M 0 0 L 10 0", 0, false));
  assert.ok(sampleTrajectoryPath("M 0 0 L 10 0", 1, false));
});

test("Tween: interpolateVectorDocuments handles missing layers array and unmatched layer items", () => {
  assert.ok(
    interpolateVectorDocuments(
      { width: 10, height: 10 },
      { width: 10, height: 10 },
      0.5,
    ),
  );
  assert.ok(
    interpolateVectorDocuments(
      {
        width: 10,
        height: 10,
        layers: [{ id: "l1", items: [{ id: "a", type: "rect" }] }],
      },
      {
        width: 10,
        height: 10,
        layers: [{ id: "l1", items: [{ id: "b", type: "rect" }] }],
      },
      0.5,
    ),
  );
});
