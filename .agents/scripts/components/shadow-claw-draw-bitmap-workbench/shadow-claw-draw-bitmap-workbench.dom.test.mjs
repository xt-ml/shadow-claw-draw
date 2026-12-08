import test from "node:test";
import { createMockOpfsRoot } from "../../../../test/helpers/mock-opfs.mjs";
import assert from "node:assert/strict";
import {
  installMockDom,
  MockCustomEvent,
  MockEvent,
} from "../../../../test/helpers/mock-dom.mjs";
import { scdraw } from "../../shadow-claw-draw-engine/scdraw.js";
import { ShadowClawDrawBitmapWorkbench } from "./shadow-claw-draw-bitmap-workbench.js";

test("DOM: ShadowClawDrawBitmapWorkbench toolbar, brush, resize canvas, selection bar, panels, and fullscreen", async () => {
  const dom = installMockDom();
  try {
    scdraw.newBitmapDocument({ width: 64, height: 64, background: "#ffffff" });
    const el = dom.mount(ShadowClawDrawBitmapWorkbench, {
      tagName: "shadow-claw-draw-bitmap-workbench",
    });
    const sr = el.shadowRoot;

    dom.triggerResize(480, 700);
    dom.triggerResize(800, 700);
    dom.triggerResize(1280, 800);

    const bmpMoreBtn = sr.getElementById("scdraw-bitmap-more-toggle");
    const bmpSecondaryBar = sr.getElementById("scdraw-bitmap-secondary-bar");
    assert.ok(bmpMoreBtn, "Bitmap More button exists");
    assert.ok(bmpSecondaryBar, "Bitmap secondary bar exists");
    assert.equal(bmpMoreBtn.hidden, false);
    assert.equal(
      bmpMoreBtn.getAttribute("aria-controls"),
      "scdraw-bitmap-secondary-bar",
    );
    bmpMoreBtn.click();
    assert.equal(bmpMoreBtn.getAttribute("aria-expanded"), "true");
    assert.equal(
      bmpSecondaryBar.classList.contains(
        "scdraw-bitmap-wb__secondary-bar--open",
      ),
      true,
    );
    bmpMoreBtn.click();
    assert.equal(bmpMoreBtn.getAttribute("aria-expanded"), "false");
    assert.equal(
      bmpSecondaryBar.classList.contains(
        "scdraw-bitmap-wb__secondary-bar--open",
      ),
      false,
    );
    sr.getElementById("scdraw-bmp-new")?.click();
    sr.getElementById("scdraw-bmp-zoom-in")?.click();
    sr.getElementById("scdraw-bmp-zoom-out")?.click();
    sr.getElementById("scdraw-bmp-zoom-readout")?.click();

    // Brush sliders
    const bSize = sr.getElementById("scdraw-brush-size");
    if (bSize) {
      bSize.value = "24";
      bSize.dispatchEvent(new MockEvent("input", { bubbles: true }));
    }
    const bHard = sr.getElementById("scdraw-brush-hard");
    if (bHard) {
      bHard.value = "0.6";
      bHard.dispatchEvent(new MockEvent("input", { bubbles: true }));
    }
    const bOp = sr.getElementById("scdraw-brush-op");
    if (bOp) {
      bOp.value = "0.8";
      bOp.dispatchEvent(new MockEvent("input", { bubbles: true }));
    }

    // Canvas resize
    const wIn = sr.getElementById("scdraw-bmp-canvas-w");
    const hIn = sr.getElementById("scdraw-bmp-canvas-h");
    if (wIn) wIn.value = "80";
    if (hIn) hIn.value = "48";
    sr.getElementById("scdraw-bmp-resize-canvas")?.click();
    assert.equal(scdraw.bitmapDoc.get().width, 80);

    // Selection & clipboard bar
    sr.getElementById("scdraw-bmp-sel-all")?.click();
    sr.getElementById("scdraw-bmp-invert-sel")?.click();
    sr.getElementById("scdraw-bmp-invert-sel")?.click();
    sr.getElementById("scdraw-bmp-copy")?.click();
    sr.getElementById("scdraw-bmp-cut")?.click();
    sr.getElementById("scdraw-bmp-paste")?.click();
    sr.getElementById("scdraw-bmp-sel-all")?.click();
    sr.getElementById("scdraw-bmp-fill-sel")?.click();
    sr.getElementById("scdraw-bmp-clear-sel")?.click();
    sr.getElementById("scdraw-bmp-crop-sel")?.click();
    sr.getElementById("scdraw-bmp-deselect")?.click();

    // Undo/redo, export PNG, bridge buttons
    sr.getElementById("scdraw-bmp-undo")?.click();
    sr.getElementById("scdraw-bmp-redo")?.click();
    sr.getElementById("scdraw-bmp-export-png")?.click();
    sr.getElementById("scdraw-push-vector")?.click();
    sr.getElementById("scdraw-bmp-send-anim")?.click();

    // Panel visibility toggles, tabs, resize handles, fullscreen
    for (const btn of sr.querySelectorAll("[data-panel-toggle]")) btn.click();
    for (const btn of sr.querySelectorAll("[data-panel-toggle]")) btn.click();
    for (const btn of sr.querySelectorAll("[data-tab]")) btn.click();
    sr.getElementById("scdraw-bmp-layers-handle")?.dispatchEvent(
      new MockCustomEvent("scdraw-resize", {
        detail: { value: 230 },
        bubbles: true,
      }),
    );
    sr.getElementById("scdraw-bmp-filters-handle")?.dispatchEvent(
      new MockCustomEvent("scdraw-resize", {
        detail: { value: 280 },
        bubbles: true,
      }),
    );

    el.toggleFullscreen(true);
    assert.equal(el.isFullscreen, true);
    el.toggleFullscreen(false);

    await Promise.resolve();
    el.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("DOM: ShadowClawDrawBitmapWorkbench save, file import, pull vector, and openFileFromUrl", async () => {
  const dom = installMockDom();
  const savedNav = globalThis.navigator;
  try {
    const { root } = createMockOpfsRoot();
    Object.defineProperty(globalThis, "navigator", {
      value: { storage: { getDirectory: async () => root } },
      configurable: true,
    });
    scdraw.newBitmapDocument({ width: 32, height: 32, background: "#ffffff" });
    const bw = dom.mount(ShadowClawDrawBitmapWorkbench, {
      tagName: "shadow-claw-draw-bitmap-workbench",
    });
    bw.shadowRoot.getElementById("scdraw-bmp-save")?.click();
    bw.shadowRoot.getElementById("scdraw-bmp-open")?.click();
    bw.shadowRoot.getElementById("scdraw-pull-vector")?.click();
    const bmpFileIn = bw.shadowRoot.getElementById("scdraw-bmp-file-input");
    if (bmpFileIn) {
      const f = new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" });
      f.name = "img.png";
      bmpFileIn.files = [f];
      bmpFileIn.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    await bw.openFileFromUrl(null);
    await new Promise((r) => setTimeout(r, 15));
    bw.disconnectedCallback();
  } finally {
    if (savedNav === undefined) delete globalThis.navigator;
    else
      Object.defineProperty(globalThis, "navigator", {
        value: savedNav,
        configurable: true,
      });
    dom.cleanup();
  }
});

test("DOM: ShadowClawDrawBitmapWorkbench handles invalid panel names, small resize guard, and OPFS catch", async () => {
  const dom = installMockDom();
  const savedNav = globalThis.navigator;
  try {
    Object.defineProperty(globalThis, "navigator", {
      value: {},
      configurable: true,
    });
    const bw = dom.mount(ShadowClawDrawBitmapWorkbench, {
      tagName: "shadow-claw-draw-bitmap-workbench",
    });
    bw.togglePanel("invalid");
    bw.togglePanel("layers", true);
    const bwW = bw.shadowRoot.getElementById("scdraw-bmp-canvas-w");
    if (bwW) bwW.value = "4";
    bw.shadowRoot.getElementById("scdraw-bmp-resize-canvas")?.click(); // w < 16 guard
    bw.shadowRoot.getElementById("scdraw-bmp-save")?.click(); // OPFS catch
    await new Promise((r) => setTimeout(r, 5));
    bw.disconnectedCallback();
  } finally {
    if (savedNav === undefined) delete globalThis.navigator;
    else
      Object.defineProperty(globalThis, "navigator", {
        value: savedNav,
        configurable: true,
      });
    dom.cleanup();
  }
});

test("DOM: ShadowClawDrawBitmapWorkbench handles locked-layer and missing-selection toolbar catches", () => {
  const dom = installMockDom();
  try {
    scdraw.newBitmapDocument({ width: 16, height: 16, background: "#ffffff" });
    scdraw.dispatchBitmapCommand({
      type: "update_layer",
      layerId: scdraw.bitmapDoc.get().layers[0].id,
      patch: { locked: true },
    });
    const bw = dom.mount(ShadowClawDrawBitmapWorkbench, {
      tagName: "shadow-claw-draw-bitmap-workbench",
    });
    bw.shadowRoot.getElementById("scdraw-bmp-cut")?.click();
    bw.shadowRoot.getElementById("scdraw-bmp-copy")?.click();
    bw.shadowRoot.getElementById("scdraw-bmp-paste")?.click();
    bw.shadowRoot.getElementById("scdraw-bmp-fill-sel")?.click();
    bw.shadowRoot.getElementById("scdraw-bmp-clear-sel")?.click();
    bw.shadowRoot.getElementById("scdraw-bmp-crop-sel")?.click();
    bw.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("DOM: ShadowClawDrawBitmapWorkbench catches export/bridge/capture engine errors", async () => {
  const dom = installMockDom();
  const origExportPng = scdraw.exportBitmapPngDataUrl;
  const origSendVec = scdraw.sendVectorToBitmap;
  const origSendBmp = scdraw.sendBitmapToVector;
  const origCap = scdraw.captureCurrentStudioToAnimationFrame;
  try {
    scdraw.exportBitmapPngDataUrl = () => {
      throw new Error("png fail");
    };
    scdraw.sendVectorToBitmap = async () => {
      throw new Error("pull fail");
    };
    scdraw.sendBitmapToVector = () => {
      throw new Error("push fail");
    };
    scdraw.captureCurrentStudioToAnimationFrame = () => {
      throw new Error("cap fail");
    };
    const bw = dom.mount(ShadowClawDrawBitmapWorkbench, {
      tagName: "shadow-claw-draw-bitmap-workbench",
    });
    bw.shadowRoot.getElementById("scdraw-bmp-export-png")?.click();
    bw.shadowRoot.getElementById("scdraw-pull-vector")?.click();
    bw.shadowRoot.getElementById("scdraw-push-vector")?.click();
    bw.shadowRoot.getElementById("scdraw-bmp-send-anim")?.click();
    await new Promise((r) => setTimeout(r, 10));
    bw.disconnectedCallback();
  } finally {
    scdraw.exportBitmapPngDataUrl = origExportPng;
    scdraw.sendVectorToBitmap = origSendVec;
    scdraw.sendBitmapToVector = origSendBmp;
    scdraw.captureCurrentStudioToAnimationFrame = origCap;
    dom.cleanup();
  }
});

test("DOM: ShadowClawDrawBitmapWorkbench handles ResizeObserver missing contentRect and null fullscreen controller", () => {
  const dom = installMockDom();
  try {
    const wb = dom.mount(ShadowClawDrawBitmapWorkbench, {
      tagName: "shadow-claw-draw-bitmap-workbench",
    });
    for (const ro of dom.resizeObservers) ro._cb([{ target: wb }]);
    wb._fullscreenController = null;
    wb.toggleFullscreen();
    wb.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawBitmapWorkbench exposes togglePanel and panelVisibility to hide/show panels for full-width stage", () => {
  assert.equal(
    typeof ShadowClawDrawBitmapWorkbench.prototype.togglePanel,
    "function",
  );
  assert.equal(
    typeof Object.getOwnPropertyDescriptor(
      ShadowClawDrawBitmapWorkbench.prototype,
      "panelVisibility",
    )?.get,
    "function",
  );

  const makeBtn = () => {
    const attrs = new Map([["aria-pressed", "true"]]);
    return {
      setAttribute: (k, v) => attrs.set(k, String(v)),
      getAttribute: (k) => attrs.get(k) ?? null,
    };
  };
  const props = new Map();
  const wbNode = {
    dataset: {},
    style: {
      setProperty: (k, v) => props.set(k, String(v)),
      getPropertyValue: (k) => props.get(k) ?? "",
    },
  };
  const btns = {
    "scdraw-bmp-toggle-toolbox": makeBtn(),
    "scdraw-bmp-toggle-layers": makeBtn(),
    "scdraw-bmp-toggle-filters": makeBtn(),
  };

  const wb = new ShadowClawDrawBitmapWorkbench();
  wb._containerWidth = 1280;
  wb.shadowRoot = {
    querySelector: (sel) => (sel === ".scdraw-bitmap-wb" ? wbNode : null),
    getElementById: (id) => btns[id] || null,
  };

  wb.togglePanel("toolbox");
  assert.equal(wbNode.dataset.showToolbox, "false");
  assert.equal(
    btns["scdraw-bmp-toggle-toolbox"].getAttribute("aria-pressed"),
    "false",
  );

  wb.togglePanel("layers");
  assert.equal(wbNode.dataset.showLayers, "true");
  assert.equal(
    btns["scdraw-bmp-toggle-layers"].getAttribute("aria-pressed"),
    "true",
  );

  wb.togglePanel("filters");
  assert.equal(wbNode.dataset.showFilters, "true");
  assert.equal(
    btns["scdraw-bmp-toggle-filters"].getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(
    props.get("--workspace-columns"),
    "minmax(0, 1fr) auto var(--layers-width) auto var(--filters-width)",
  );
  assert.deepEqual(wb.panelVisibility, {
    toolbox: false,
    layers: true,
    filters: true,
  });

  wb.togglePanel("toolbox", true);
  wb.togglePanel("layers", true);
  wb.togglePanel("filters", true);
  assert.equal(wbNode.dataset.showToolbox, "true");
  assert.equal(wbNode.dataset.showLayers, "true");
  assert.equal(wbNode.dataset.showFilters, "true");
  assert.equal(
    props.get("--workspace-columns"),
    "156px minmax(0, 1fr) auto var(--layers-width) auto var(--filters-width)",
  );
  assert.deepEqual(wb.panelVisibility, {
    toolbox: true,
    layers: true,
    filters: true,
  });
});
