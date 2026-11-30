import test from "node:test";
import assert from "node:assert/strict";
import { computeElementBBox } from "./compute-element-bbox.js";
import { computeSelectionBBox } from "./compute-selection-bbox.js";
import { translateElement } from "./translate-element.js";
import { hitTestPoint } from "./hit-test-point.js";
import { parseSvgPathData } from "./parse-svg-path-data.js";
import { pointsToSmoothSvgPath } from "./points-to-smooth-svg-path.js";
import { simplifyPoints } from "./simplify-points.js";
import { snapValue } from "./snap-value.js";
import { createVectorDocument } from "./create-vector-document.js";
import { createVectorLayer } from "./create-vector-layer.js";
import { createRegularPolygonPoints } from "./create-regular-polygon-points.js";
import { createStarPoints } from "./create-star-points.js";
import { applyVectorCommand } from "./apply-vector-command.js";
import { normalizeVectorElement } from "./normalize-vector-element.js";
import { findAllElements } from "./find-all-elements.js";

test("Vector: computeElementBBox, translateElement, hitTestPoint across all element types", () => {
  assert.deepEqual(computeElementBBox(null), {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  });
  assert.deepEqual(computeSelectionBBox([]), {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  });

  const elements = [
    { id: "r", type: "rect", x: 10, y: 20, width: 40, height: 30 },
    { id: "img", type: "image", x: 5, y: 5, width: 20, height: 20 },
    { id: "e", type: "ellipse", cx: 50, cy: 60, rx: 10, ry: 20 },
    { id: "c", type: "circle", cx: 30, cy: 40, r: 15 },
    { id: "l", type: "line", x1: 10, y1: 50, x2: 40, y2: 10 },
    {
      id: "poly",
      type: "polygon",
      cx: 20,
      cy: 20,
      points: [
        { x: 0, y: 0 },
        { x: 20, y: 10 },
        { x: 10, y: 30 },
      ],
    },
    { id: "polyEmpty", type: "polygon", points: [] },
    { id: "star", type: "star", points: createStarPoints(50, 50, 20, 10, 5) },
    {
      id: "pline",
      type: "polyline",
      points: [
        { x: 0, y: 0 },
        { x: 10, y: 10 },
      ],
    },
    {
      id: "path1",
      type: "path",
      d: "M 0 0 L 20 10 H 30 V 40 C 10 10 20 20 50 50 Q 60 10 70 20 Z",
    },
    { id: "pathEmpty", type: "path", d: "" },
    {
      id: "pathNodes",
      type: "path",
      closed: true,
      nodes: [
        { x: 0, y: 0, handleIn: null, handleOut: { x: 5, y: 5 }, mode: "cusp" },
        {
          x: 20,
          y: 20,
          handleIn: { x: 15, y: 15 },
          handleOut: null,
          mode: "cusp",
        },
      ],
      d: "M 0 0 L 20 20 Z",
    },
    {
      id: "t1",
      type: "text",
      x: 100,
      y: 100,
      fontSize: 20,
      text: "Hello",
      textAnchor: "start",
    },
    {
      id: "t2",
      type: "text",
      x: 100,
      y: 100,
      fontSize: 20,
      text: "Mid",
      textAnchor: "middle",
    },
    {
      id: "t3",
      type: "text",
      x: 100,
      y: 100,
      fontSize: 20,
      text: "End",
      textAnchor: "end",
    },
    {
      id: "g",
      type: "group",
      children: [{ id: "gr", type: "rect", x: 5, y: 5, width: 10, height: 10 }],
    },
    { id: "unk", type: "unknown" },
  ];

  for (const el of elements) {
    const b = computeElementBBox(el);
    assert.equal(typeof b.width, "number");
    translateElement(el, 0, 0); // no-op branch
    translateElement(el, 10, 5);
  }

  assert.equal(hitTestPoint(null, 0, 0), false);
  assert.equal(
    hitTestPoint(
      {
        id: "v",
        type: "rect",
        x: 0,
        y: 0,
        width: 10,
        height: 10,
        visible: false,
      },
      5,
      5,
    ),
    false,
  );
  assert.equal(
    hitTestPoint(
      {
        id: "lk",
        type: "rect",
        x: 0,
        y: 0,
        width: 10,
        height: 10,
        locked: true,
      },
      5,
      5,
    ),
    false,
  );
  assert.equal(
    hitTestPoint(
      { id: "ok", type: "rect", x: 10, y: 10, width: 20, height: 20 },
      15,
      15,
    ),
    true,
  );
  assert.equal(
    hitTestPoint(
      { id: "ok", type: "rect", x: 10, y: 10, width: 20, height: 20 },
      200,
      200,
    ),
    false,
  );
});

test("Vector: path parsing, smoothing, polygon/star, commands & edge branches", () => {
  const cmds = parseSvgPathData(
    "M 0 0 l 10 5 h 5 v 5 c 1 2 3 4 5 6 s 2 3 4 5 q 1 2 3 4 t 5 6 a 5 5 0 0 1 10 10 z",
  );
  assert.ok(cmds.length >= 8);
  assert.deepEqual(parseSvgPathData(""), []);

  assert.equal(pointsToSmoothSvgPath([]), "");
  assert.equal(pointsToSmoothSvgPath([{ x: 5, y: 6 }]), "M 5 6");
  assert.equal(
    pointsToSmoothSvgPath([
      { x: 0, y: 0 },
      { x: 10, y: 10 },
    ]),
    "M 0 0 L 10 10",
  );
  assert.ok(
    pointsToSmoothSvgPath([
      { x: 0, y: 0 },
      { x: 5, y: 10 },
      { x: 10, y: 0 },
      { x: 15, y: 10 },
    ]).includes("Q"),
  );

  assert.equal(simplifyPoints([{ x: 0, y: 0 }], 2).length, 1);
  assert.equal(snapValue(13, 10, false), 13);
  assert.equal(snapValue(13, 10, true), 10);

  assert.equal(createRegularPolygonPoints(0, 0, 10, 6).length, 6);
  assert.equal(createVectorLayer({ name: "L" }).name, "L");
  const doc = createVectorDocument({ width: 400, height: 300 });
  assert.equal(findAllElements(doc).length, 0);

  // Unknown command & error branches in applyVectorCommand
  assert.throws(
    () => applyVectorCommand(doc, { type: "nonexistent" }),
    /Unknown vector command/,
  );
  const bad = applyVectorCommand(doc, {
    type: "delete_elements",
    ids: ["missing"],
  });
  assert.equal(bad.changed, false);
  assert.ok(
    normalizeVectorElement({ type: "polyline", points: [{ x: 0, y: 0 }] }).id,
  );
});

test("Vector: parseSvgPathData handles comma-separated negative coords and S/T/A/H/V commands", () => {
  // parseSvgPathData with comma-separated & negative numbers, implicit L after M, S/T/A/H/V
  assert.ok(
    parseSvgPathData(
      "M10,-20 30,40 h-5 v10 c1,2 3,4 5,6 s2,3 4,5 q1,2 3,4 t2,2 a5,5 0 1,0 10,10 z",
    ).length > 5,
  );
});

test("Vector: helper defaults for polygon, star, bbox, and normalizeVectorElement", () => {
  assert.ok(createVectorDocument().layers.length === 1);
  assert.equal(createRegularPolygonPoints(0, 0, 10).length, 6);
  assert.equal(createRegularPolygonPoints(0, 0, 10, 2).length, 3);
  assert.equal(createStarPoints(0, 0, 10).length, 10);
  assert.equal(createStarPoints(0, 0, 10, 5, 2).length, 6);
  assert.deepEqual(computeElementBBox({ type: "rect" }), {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  });
  assert.ok(normalizeVectorElement({ type: "rect" }).id);
  assert.ok(normalizeVectorElement({ type: "group" }).children);
  assert.ok(normalizeVectorElement({ type: "text" }).text !== undefined);
});

test("Vector: parseSvgPathData handles truncated commands and implicit relative lineto", () => {
  // parseSvgPathData truncated / relative implicit lineto / invalid tokens
  assert.deepEqual(parseSvgPathData("M"), []);
  assert.ok(parseSvgPathData("m 1 2 3 4").length >= 2);
  assert.deepEqual(parseSvgPathData("L"), []);
  assert.deepEqual(parseSvgPathData("Q 1"), []);
  assert.deepEqual(parseSvgPathData("X 1 2"), []);
  assert.ok(
    parseSvgPathData("M 1 2 H 5 V 6 C 1 2 3 4 5 6 Q 1 2 3 4 Z").length >= 5,
  );
});
