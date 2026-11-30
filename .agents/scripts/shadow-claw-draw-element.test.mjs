import test from "node:test";
import assert from "node:assert/strict";
import { ShadowClawDrawResizeHandle } from "./components/shadow-claw-draw-resize-handle.js";
import { ShadowClawDrawToolbox } from "./components/shadow-claw-draw-toolbox/shadow-claw-draw-toolbox.js";
import { ShadowClawDrawLayersPanel } from "./components/shadow-claw-draw-layers-panel.js";
import { ShadowClawDrawInspector } from "./components/shadow-claw-draw-inspector.js";
import { ShadowClawDrawStatusBar } from "./components/shadow-claw-draw-status-bar.js";
import { ShadowClawDrawVectorCanvas } from "./components/shadow-claw-draw-vector-canvas/shadow-claw-draw-vector-canvas.js";
import { ShadowClawDrawVectorWorkbench } from "./components/shadow-claw-draw-vector-workbench/shadow-claw-draw-vector-workbench.js";
import { ShadowClawDrawFilterPanel } from "./components/shadow-claw-draw-filter-panel/shadow-claw-draw-filter-panel.js";
import { ShadowClawDrawBitmapCanvas } from "./components/shadow-claw-draw-bitmap-canvas/shadow-claw-draw-bitmap-canvas.js";
import { ShadowClawDrawBitmapWorkbench } from "./components/shadow-claw-draw-bitmap-workbench/shadow-claw-draw-bitmap-workbench.js";
import { resolveWorkbenchFullscreenState } from "./components/shadow-claw-draw-styles/resolve-workbench-fullscreen-state.js";
import { setupWorkbenchFullscreen } from "./components/shadow-claw-draw-styles/setup-workbench-fullscreen.js";
import {
  ShadowClawDrawTimeline,
  ShadowClawDrawAnimationStage,
  ShadowClawDrawExportPanel,
  ShadowClawDrawCapturePanel,
  ShadowClawDrawAnimationWorkbench,
} from "./shadow-claw-draw-element.js";
import * as barrel from "./shadow-claw-draw-element.js";

test("Pass 1 Barrel & Classes: export cleanly in Node.js", () => {
  assert.ok(ShadowClawDrawResizeHandle);
  assert.ok(ShadowClawDrawToolbox);
  assert.ok(ShadowClawDrawLayersPanel);
  assert.ok(ShadowClawDrawInspector);
  assert.ok(ShadowClawDrawStatusBar);
  assert.ok(ShadowClawDrawVectorCanvas);
  assert.ok(ShadowClawDrawVectorWorkbench);

  assert.equal(
    barrel.ShadowClawDrawVectorWorkbench,
    ShadowClawDrawVectorWorkbench,
  );
  assert.equal(barrel.ShadowClawDrawVectorCanvas, ShadowClawDrawVectorCanvas);
  assert.equal(barrel.ShadowClawDrawToolbox, ShadowClawDrawToolbox);
  assert.equal(barrel.ShadowClawDrawLayersPanel, ShadowClawDrawLayersPanel);
  assert.equal(barrel.ShadowClawDrawInspector, ShadowClawDrawInspector);
  assert.equal(barrel.ShadowClawDrawStatusBar, ShadowClawDrawStatusBar);
  assert.equal(barrel.ShadowClawDrawResizeHandle, ShadowClawDrawResizeHandle);
});

test("Pass 2 Barrel & Classes: export cleanly in Node.js", () => {
  assert.ok(ShadowClawDrawFilterPanel);
  assert.ok(ShadowClawDrawBitmapCanvas);
  assert.ok(ShadowClawDrawBitmapWorkbench);

  assert.equal(barrel.ShadowClawDrawFilterPanel, ShadowClawDrawFilterPanel);
  assert.equal(barrel.ShadowClawDrawBitmapCanvas, ShadowClawDrawBitmapCanvas);
  assert.equal(
    barrel.ShadowClawDrawBitmapWorkbench,
    ShadowClawDrawBitmapWorkbench,
  );
  assert.equal(typeof resolveWorkbenchFullscreenState, "function");
  assert.equal(typeof setupWorkbenchFullscreen, "function");
  assert.equal(
    typeof ShadowClawDrawBitmapWorkbench.prototype.toggleFullscreen,
    "function",
  );
  assert.equal(
    typeof Object.getOwnPropertyDescriptor(
      ShadowClawDrawBitmapWorkbench.prototype,
      "isFullscreen",
    )?.get,
    "function",
  );
});

test("Phase 3 Barrel & Classes: all 5 Animation Studio components export cleanly in Node.js", () => {
  assert.equal(typeof ShadowClawDrawTimeline, "function");
  assert.equal(typeof ShadowClawDrawAnimationStage, "function");
  assert.equal(typeof ShadowClawDrawExportPanel, "function");
  assert.equal(typeof ShadowClawDrawCapturePanel, "function");
  assert.equal(typeof ShadowClawDrawAnimationWorkbench, "function");
});
