import test from "node:test";
import { computeWorkspaceGridColumns } from "../shadow-claw-draw-styles/compute-workspace-grid-columns.js";
import { createMockOpfsRoot } from "../../../../test/helpers/mock-opfs.mjs";
import assert from "node:assert/strict";
import {
  installMockDom,
  MockCustomEvent,
  MockEvent,
} from "../../../../test/helpers/mock-dom.mjs";
import { scdraw } from "../../shadow-claw-draw-engine/scdraw.js";
import { ShadowClawDrawVectorWorkbench } from "./shadow-claw-draw-vector-workbench.js";

test("DOM: ShadowClawDrawVectorWorkbench toolbar, panels, resize, fullscreen, tabs, and import/export", async () => {
  const dom = installMockDom();
  try {
    scdraw.newVectorDocument({ width: 400, height: 300 });
    const el = dom.mount(ShadowClawDrawVectorWorkbench, {
      tagName: "shadow-claw-draw-vector-workbench",
    });
    const sr = el.shadowRoot;

    // Responsive layout across phone, tablet, desktop
    dom.triggerResize(480, 700);
    dom.triggerResize(800, 700);
    dom.triggerResize(1280, 800);

    // Toolbar buttons & secondary drawer toggle
    const vecMoreBtn = sr.getElementById("scdraw-vector-more-toggle");
    const vecSecondaryBar = sr.getElementById("scdraw-vector-secondary-bar");
    assert.ok(vecMoreBtn, "Vector More button exists");
    assert.ok(vecSecondaryBar, "Vector secondary bar exists");
    assert.equal(vecMoreBtn.hidden, false);
    assert.equal(
      vecMoreBtn.getAttribute("aria-controls"),
      "scdraw-vector-secondary-bar",
    );
    vecMoreBtn.click();
    assert.equal(vecMoreBtn.getAttribute("aria-expanded"), "true");
    assert.equal(
      vecSecondaryBar.classList.contains(
        "scdraw-vector-wb__secondary-bar--open",
      ),
      true,
    );
    vecMoreBtn.click();
    assert.equal(vecMoreBtn.getAttribute("aria-expanded"), "false");
    assert.equal(
      vecSecondaryBar.classList.contains(
        "scdraw-vector-wb__secondary-bar--open",
      ),
      false,
    );
    sr.getElementById("scdraw-btn-new")?.click();
    scdraw.dispatchVectorCommand({
      type: "add_element",
      element: { type: "rect", x: 10, y: 10, width: 40, height: 40 },
    });
    sr.getElementById("scdraw-btn-undo")?.click();
    sr.getElementById("scdraw-btn-redo")?.click();
    sr.getElementById("scdraw-btn-grid")?.click();
    sr.getElementById("scdraw-btn-snap")?.click();
    sr.getElementById("scdraw-btn-zoom-in")?.click();
    sr.getElementById("scdraw-btn-zoom-out")?.click();
    sr.getElementById("scdraw-zoom-readout")?.click();
    sr.getElementById("scdraw-btn-export-svg")?.click();
    sr.getElementById("scdraw-vec-send-anim")?.click();

    // Import SVG file
    const fileIn = sr.getElementById("scdraw-svg-file-input");
    if (fileIn) {
      const svgBlob = new Blob(
        [
          '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="150"><rect x="2" y="2" width="10" height="10"/></svg>',
        ],
        { type: "image/svg+xml" },
      );
      svgBlob.name = "test.svg";
      fileIn.files = [svgBlob];
      fileIn.dispatchEvent(new MockEvent("change", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 10));
    }

    // Panel visibility toggles & mobile tabs
    for (const btn of sr.querySelectorAll("[data-panel-toggle]")) btn.click();
    for (const btn of sr.querySelectorAll("[data-panel-toggle]")) btn.click();
    for (const btn of sr.querySelectorAll("[data-tab]")) btn.click();

    // Resize handles
    sr.getElementById("scdraw-layers-handle")?.dispatchEvent(
      new MockCustomEvent("scdraw-resize", {
        detail: { value: 240 },
        bubbles: true,
      }),
    );
    sr.getElementById("scdraw-inspector-handle")?.dispatchEvent(
      new MockCustomEvent("scdraw-resize", {
        detail: { value: 300 },
        bubbles: true,
      }),
    );

    // Fullscreen toggle
    el.toggleFullscreen(true);
    assert.equal(el.isFullscreen, true);
    el.toggleFullscreen(false);
    assert.equal(el.isFullscreen, false);

    await Promise.resolve();
    el.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("DOM: ShadowClawDrawVectorWorkbench OPFS save, import SVG, and openFileFromUrl", async () => {
  const dom = installMockDom();
  const savedNav = globalThis.navigator;
  try {
    const { root } = createMockOpfsRoot();
    Object.defineProperty(globalThis, "navigator", {
      value: { storage: { getDirectory: async () => root } },
      configurable: true,
    });
    scdraw.newVectorDocument({ width: 200, height: 150 });
    const vw = dom.mount(ShadowClawDrawVectorWorkbench, {
      tagName: "shadow-claw-draw-vector-workbench",
    });
    vw.shadowRoot.getElementById("scdraw-btn-save")?.click();
    vw.shadowRoot.getElementById("scdraw-btn-import-svg")?.click();
    await vw.openFileFromUrl(null);
    await new Promise((r) => setTimeout(r, 10));
    vw.disconnectedCallback();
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

test("DOM: ShadowClawDrawVectorWorkbench ignores invalid panel names and catches OPFS save failure", async () => {
  const dom = installMockDom();
  const savedNav = globalThis.navigator;
  try {
    Object.defineProperty(globalThis, "navigator", {
      value: {},
      configurable: true,
    });
    const vw = dom.mount(ShadowClawDrawVectorWorkbench, {
      tagName: "shadow-claw-draw-vector-workbench",
    });
    vw.togglePanel("invalid");
    vw.togglePanel("layers", true);
    vw.shadowRoot.getElementById("scdraw-btn-save")?.click(); // OPFS unavailable catch
    await new Promise((r) => setTimeout(r, 5));
    vw.disconnectedCallback();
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

test("DOM: ShadowClawDrawVectorWorkbench switches mobile xml and canvas tabs with inspector child", () => {
  const dom = installMockDom();
  try {
    const vw = dom.mount(ShadowClawDrawVectorWorkbench, {
      tagName: "shadow-claw-draw-vector-workbench",
    });
    const inspEl = vw.shadowRoot.querySelector("shadow-claw-draw-inspector");
    if (inspEl) inspEl.setXmlMode = () => {};
    vw._setMobileTab("xml");
    vw._setMobileTab("canvas");
    vw.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("DOM: ShadowClawDrawVectorWorkbench catches capture-to-animation error", () => {
  const dom = installMockDom();
  const origCap = scdraw.captureCurrentStudioToAnimationFrame;
  try {
    scdraw.captureCurrentStudioToAnimationFrame = () => {
      throw new Error("cap fail");
    };
    const vw = dom.mount(ShadowClawDrawVectorWorkbench, {
      tagName: "shadow-claw-draw-vector-workbench",
    });
    vw.shadowRoot.getElementById("scdraw-vec-send-anim")?.click();
    vw.disconnectedCallback();
  } finally {
    scdraw.captureCurrentStudioToAnimationFrame = origCap;
    dom.cleanup();
  }
});

test("DOM: ShadowClawDrawVectorWorkbench handles ResizeObserver missing contentRect and null fullscreen controller", () => {
  const dom = installMockDom();
  try {
    const wb = dom.mount(ShadowClawDrawVectorWorkbench, {
      tagName: "shadow-claw-draw-vector-workbench",
    });
    for (const ro of dom.resizeObservers) ro._cb([{ target: wb }]);
    wb._fullscreenController = null;
    wb.toggleFullscreen();
    wb.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawVectorWorkbench exposes togglePanel, panelVisibility, and computeWorkspaceGridColumns for full-width stage", () => {
  assert.equal(typeof computeWorkspaceGridColumns, "function");
  assert.equal(
    typeof ShadowClawDrawVectorWorkbench.prototype.togglePanel,
    "function",
  );
  assert.equal(
    typeof Object.getOwnPropertyDescriptor(
      ShadowClawDrawVectorWorkbench.prototype,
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
    "scdraw-vec-toggle-toolbox": makeBtn(),
    "scdraw-vec-toggle-layers": makeBtn(),
    "scdraw-vec-toggle-inspector": makeBtn(),
  };

  const wb = new ShadowClawDrawVectorWorkbench();
  wb._containerWidth = 1280;
  wb.shadowRoot = {
    querySelector: (sel) => (sel === ".scdraw-vector-wb" ? wbNode : null),
    getElementById: (id) => btns[id] || null,
  };

  wb.togglePanel("toolbox");
  wb.togglePanel("layers");
  wb.togglePanel("inspector");
  assert.equal(wbNode.dataset.showToolbox, "false");
  assert.equal(wbNode.dataset.showLayers, "true");
  assert.equal(wbNode.dataset.showInspector, "true");
  assert.equal(
    btns["scdraw-vec-toggle-toolbox"].getAttribute("aria-pressed"),
    "false",
  );
  assert.equal(
    btns["scdraw-vec-toggle-layers"].getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(
    btns["scdraw-vec-toggle-inspector"].getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(
    props.get("--workspace-columns"),
    "minmax(0, 1fr) auto var(--layers-width) auto var(--inspector-width)",
  );
  assert.deepEqual(wb.panelVisibility, {
    toolbox: false,
    layers: true,
    inspector: true,
  });

  wb.togglePanel("toolbox", true);
  wb.togglePanel("layers", true);
  wb.togglePanel("inspector", true);
  assert.equal(
    props.get("--workspace-columns"),
    "156px minmax(0, 1fr) auto var(--layers-width) auto var(--inspector-width)",
  );
  assert.deepEqual(wb.panelVisibility, {
    toolbox: true,
    layers: true,
    inspector: true,
  });
});

test("ShadowClawDrawVectorWorkbench exposes toggleFullscreen method and isFullscreen getter", () => {
  assert.equal(
    typeof ShadowClawDrawVectorWorkbench.prototype.toggleFullscreen,
    "function",
  );
  assert.equal(
    typeof Object.getOwnPropertyDescriptor(
      ShadowClawDrawVectorWorkbench.prototype,
      "isFullscreen",
    )?.get,
    "function",
  );
});
