import test from "node:test";
import assert from "node:assert/strict";
import { installMockDom, MockEvent } from "../../../test/helpers/mock-dom.mjs";
import { scdraw } from "../shadow-claw-draw-engine/scdraw.js";
import { ShadowClawDrawResizeHandle } from "./shadow-claw-draw-resize-handle.js";
import { ShadowClawDrawStatusBar } from "./shadow-claw-draw-status-bar.js";
import { ShadowClawDrawToolbox } from "./shadow-claw-draw-toolbox/shadow-claw-draw-toolbox.js";
import { ShadowClawDrawFilterPanel } from "./shadow-claw-draw-filter-panel/shadow-claw-draw-filter-panel.js";
import { ShadowClawDrawLayersPanel } from "./shadow-claw-draw-layers-panel.js";
import { ShadowClawDrawInspector } from "./shadow-claw-draw-inspector.js";
import { ShadowClawDrawAnimationStage } from "./shadow-claw-draw-animation-stage.js";
import { ShadowClawDrawTimeline } from "./shadow-claw-draw-timeline.js";
import { ShadowClawDrawCapturePanel } from "./shadow-claw-draw-capture-panel.js";
import { ShadowClawDrawExportPanel } from "./shadow-claw-draw-export-panel.js";
import { ShadowClawDrawBitmapCanvas } from "./shadow-claw-draw-bitmap-canvas/shadow-claw-draw-bitmap-canvas.js";
import { ShadowClawDrawVectorCanvas } from "./shadow-claw-draw-vector-canvas/shadow-claw-draw-vector-canvas.js";
import { ShadowClawDrawVectorWorkbench } from "./shadow-claw-draw-vector-workbench/shadow-claw-draw-vector-workbench.js";
import { ShadowClawDrawBitmapWorkbench } from "./shadow-claw-draw-bitmap-workbench/shadow-claw-draw-bitmap-workbench.js";
import { ShadowClawDrawAnimationWorkbench } from "./shadow-claw-draw-animation-workbench/shadow-claw-draw-animation-workbench.js";

test("ShadowClawDraw Components: calling lifecycle/sync methods without shadowRoot exits cleanly", () => {
  const ctors = [
    ShadowClawDrawResizeHandle,
    ShadowClawDrawStatusBar,
    ShadowClawDrawToolbox,
    ShadowClawDrawFilterPanel,
    ShadowClawDrawLayersPanel,
    ShadowClawDrawInspector,
    ShadowClawDrawAnimationStage,
    ShadowClawDrawTimeline,
    ShadowClawDrawCapturePanel,
    ShadowClawDrawExportPanel,
    ShadowClawDrawBitmapCanvas,
    ShadowClawDrawVectorCanvas,
    ShadowClawDrawVectorWorkbench,
    ShadowClawDrawBitmapWorkbench,
    ShadowClawDrawAnimationWorkbench,
  ];
  for (const Ctor of ctors) {
    const inst = new Ctor();
    inst.shadowRoot = null;
    inst.disconnectedCallback?.();
    inst.render?.();
    inst._attachListeners?.();
    inst._syncUI?.(scdraw.animationDoc.get(), 0, false);
    inst._syncInspector?.();
    inst._renderList?.();
    inst._syncValues?.(scdraw.bitmapDoc.get());
    inst._syncState?.("select", "#000", "#fff");
    inst._syncCanvasMode?.("vector");
    inst._clearOnionSkin?.();
    inst._stopRaf?.();
    inst._setupResizeObserver?.();
  }
  assert.ok(true);
});
