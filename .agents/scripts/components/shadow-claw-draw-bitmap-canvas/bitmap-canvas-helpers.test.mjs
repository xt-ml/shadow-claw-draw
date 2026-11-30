import test from "node:test";
import assert from "node:assert/strict";
import { clientToBitmapPoint } from "./client-to-bitmap-point.js";
import { computeBrushCursorRadius } from "./compute-brush-cursor-radius.js";
import { computeFitScale } from "./compute-fit-scale.js";
import { isPointInsideRect } from "./is-point-inside-rect.js";
import { translateSelectionRect } from "./translate-selection-rect.js";

test("Bitmap Canvas helpers: clientToBitmapPoint, computeBrushCursorRadius & computeFitScale", () => {
  const pt = clientToBitmapPoint({
    clientX: 250,
    clientY: 150,
    rect: { left: 50, top: 50, width: 400, height: 200 },
    canvasWidth: 800,
    canvasHeight: 400,
  });
  assert.deepEqual(pt, { x: 400, y: 200 });
  assert.equal(computeBrushCursorRadius({ brushSize: 16, zoom: 1.5 }), 12);
  const fit = computeFitScale({
    stageWidth: 340,
    stageHeight: 340,
    docWidth: 800,
    docHeight: 600,
    padding: 24,
  });
  assert.ok(fit > 0.3 && fit < 0.45);

  assert.equal(
    isPointInsideRect(
      { x: 15, y: 20 },
      { x: 10, y: 10, width: 20, height: 20 },
    ),
    true,
  );
  assert.equal(
    isPointInsideRect(
      { x: 30, y: 20 },
      { x: 10, y: 10, width: 20, height: 20 },
    ),
    false,
  );
  assert.equal(isPointInsideRect({ x: 5, y: 5 }, null), false);

  assert.deepEqual(
    translateSelectionRect(
      { x: 10, y: 10, width: 20, height: 15, inverted: false },
      -25,
      50,
      40,
      40,
    ),
    { x: 0, y: 25, width: 20, height: 15, inverted: false },
  );
});
