import test from "node:test";
import assert from "node:assert/strict";
import { getToolboxItemsForMode } from "./get-toolbox-items-for-mode.js";

test("Toolbox helpers: exposes vector and bitmap tools with shortLabel, svgPath, and shortcuts", () => {
  const vecTools = getToolboxItemsForMode("vector");
  assert.ok(
    vecTools.some(
      (t) =>
        t.id === "select" &&
        t.shortcut === "V" &&
        t.shortLabel === "Select" &&
        t.svgPath.includes("<"),
    ),
  );
  assert.ok(
    vecTools.some(
      (t) => t.id === "node" && t.shortcut === "A" && t.shortLabel === "Node",
    ),
  );
  assert.ok(
    vecTools.some(
      (t) => t.id === "pen" && t.shortcut === "P" && t.shortLabel === "Pen",
    ),
  );
  assert.ok(
    vecTools.some(
      (t) =>
        t.id === "pencil" && t.shortcut === "B" && t.shortLabel === "Pencil",
    ),
  );
  assert.ok(
    vecTools.some(
      (t) => t.id === "rect" && t.shortcut === "R" && t.shortLabel === "Rect",
    ),
  );
  assert.ok(
    vecTools.some(
      (t) =>
        t.id === "ellipse" && t.shortcut === "E" && t.shortLabel === "Ellipse",
    ),
  );
  assert.ok(vecTools.some((t) => t.id === "star" && t.shortLabel === "Star"));
  assert.ok(
    vecTools.some(
      (t) => t.id === "text" && t.shortcut === "T" && t.shortLabel === "Text",
    ),
  );

  const bmpTools = getToolboxItemsForMode("bitmap");
  assert.ok(
    bmpTools.some(
      (t) =>
        t.id === "brush" &&
        t.shortcut === "B" &&
        t.shortLabel === "Brush" &&
        t.svgPath.includes("<"),
    ),
  );
  assert.ok(
    bmpTools.some(
      (t) =>
        t.id === "eraser" && t.shortcut === "E" && t.shortLabel === "Eraser",
    ),
  );
  assert.ok(
    bmpTools.some(
      (t) => t.id === "fill" && t.shortcut === "G" && t.shortLabel === "Fill",
    ),
  );
  assert.ok(
    bmpTools.some(
      (t) =>
        t.id === "select" && t.shortcut === "M" && t.shortLabel === "Select",
    ),
  );
});
