import test from "node:test";
import { createMockOpfsRoot } from "../../../../test/helpers/mock-opfs.mjs";
import assert from "node:assert/strict";
import {
  installMockDom,
  MockCustomEvent,
  MockEvent,
} from "../../../../test/helpers/mock-dom.mjs";
import { scdraw } from "../../shadow-claw-draw-engine/scdraw.js";
import { ShadowClawDrawAnimationWorkbench } from "./shadow-claw-draw-animation-workbench.js";

test("DOM: ShadowClawDrawAnimationWorkbench toolbar, mode switch, stage resize, shortcuts, panels, and fullscreen", async () => {
  const dom = installMockDom();
  try {
    scdraw.newAnimationDocument({ mode: "vector", width: 200, height: 150 });
    scdraw.dispatchAnimationCommand({ type: "add_frame" });
    const el = dom.mount(ShadowClawDrawAnimationWorkbench, {
      tagName: "shadow-claw-draw-animation-workbench",
    });
    const sr = el.shadowRoot;

    dom.triggerResize(480, 700);
    dom.triggerResize(800, 700);
    dom.triggerResize(1280, 800);

    const animMoreBtn = sr.getElementById("scdraw-anim-more-toggle");
    const animSecondaryBar = sr.getElementById("scdraw-anim-secondary-bar");
    assert.ok(animMoreBtn, "Animation More button exists");
    assert.ok(animSecondaryBar, "Animation secondary bar exists");
    assert.equal(animMoreBtn.hidden, false);
    animMoreBtn.click();
    assert.equal(animMoreBtn.getAttribute("aria-expanded"), "true");
    assert.equal(
      animSecondaryBar.classList.contains(
        "scdraw-anim-wb__secondary-bar--open",
      ),
      true,
    );
    animMoreBtn.click();
    assert.equal(animMoreBtn.getAttribute("aria-expanded"), "false");
    assert.equal(
      animSecondaryBar.classList.contains(
        "scdraw-anim-wb__secondary-bar--open",
      ),
      false,
    );
    sr.getElementById("scdraw-anim-play")?.click();
    sr.getElementById("scdraw-anim-play")?.click();
    sr.getElementById("scdraw-anim-undo")?.click();
    sr.getElementById("scdraw-anim-redo")?.click();

    // Resize stage
    const wIn = sr.getElementById("scdraw-anim-canvas-w");
    const hIn = sr.getElementById("scdraw-anim-canvas-h");
    if (wIn) wIn.value = "240";
    if (hIn) hIn.value = "180";
    sr.getElementById("scdraw-anim-resize-canvas")?.click();
    assert.equal(scdraw.animationDoc.get().width, 240);

    // Switch mode to bitmap and back
    const modeSel = sr.getElementById("scdraw-anim-mode");
    if (modeSel) {
      modeSel.value = "bitmap";
      modeSel.dispatchEvent(new MockEvent("change", { bubbles: true }));
      modeSel.value = "vector";
      modeSel.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    sr.getElementById("scdraw-anim-new")?.click();

    // Keyboard shortcuts on window
    for (const ev of [
      { key: " " },
      { key: " " },
      { key: "." },
      { key: "," },
      { key: "Home" },
      { key: "End" },
      { key: "o" },
      { key: "z", ctrlKey: true },
      { key: "z", ctrlKey: true, shiftKey: true },
    ]) {
      dom.window.dispatchEvent(
        new MockEvent("keydown", { bubbles: true, cancelable: true, ...ev }),
      );
    }

    // Panel visibility toggles, mobile tabs, right sub-tabs, resize handles
    for (const btn of sr.querySelectorAll("[data-panel-toggle]")) btn.click();
    for (const btn of sr.querySelectorAll("[data-panel-toggle]")) btn.click();
    for (const btn of sr.querySelectorAll("[data-tab]")) btn.click();
    for (const btn of sr.querySelectorAll("[data-right-tab]")) btn.click();
    sr.getElementById("scdraw-anim-layers-handle")?.dispatchEvent(
      new MockCustomEvent("scdraw-resize", {
        detail: { value: 230 },
        bubbles: true,
      }),
    );
    sr.getElementById("scdraw-anim-right-handle")?.dispatchEvent(
      new MockCustomEvent("scdraw-resize", {
        detail: { value: 300 },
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

test("DOM: ShadowClawDrawAnimationWorkbench save, import, rasterize, and openFileFromUrl", async () => {
  const dom = installMockDom();
  const savedNav = globalThis.navigator;
  try {
    const { root } = createMockOpfsRoot();
    Object.defineProperty(globalThis, "navigator", {
      value: { storage: { getDirectory: async () => root } },
      configurable: true,
    });
    scdraw.newAnimationDocument({ mode: "vector", width: 120, height: 90 });
    const aw = dom.mount(ShadowClawDrawAnimationWorkbench, {
      tagName: "shadow-claw-draw-animation-workbench",
    });
    aw.shadowRoot.getElementById("scdraw-anim-save")?.click();
    aw.shadowRoot.getElementById("scdraw-anim-import")?.click();
    aw.shadowRoot.getElementById("scdraw-anim-rasterize")?.click();
    const animFileIn = aw.shadowRoot.getElementById("scdraw-anim-file-input");
    if (animFileIn) {
      const f = new Blob(
        [
          '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="60"></svg>',
        ],
        { type: "image/svg+xml" },
      );
      f.name = "a.svg";
      animFileIn.files = [f];
      animFileIn.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    await aw.openFileFromUrl(null);
    await new Promise((r) => setTimeout(r, 15));
    aw.disconnectedCallback();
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

test("DOM: ShadowClawDrawAnimationWorkbench handles invalid panel names, small resize guard, input keydown, and OPFS catch", async () => {
  const dom = installMockDom();
  const savedNav = globalThis.navigator;
  try {
    Object.defineProperty(globalThis, "navigator", {
      value: {},
      configurable: true,
    });
    const aw = dom.mount(ShadowClawDrawAnimationWorkbench, {
      tagName: "shadow-claw-draw-animation-workbench",
    });
    aw.togglePanel("invalid");
    aw.togglePanel("layers", true);
    const awW = aw.shadowRoot.getElementById("scdraw-anim-canvas-w");
    if (awW) awW.value = "4";
    aw.shadowRoot.getElementById("scdraw-anim-resize-canvas")?.click(); // w < 16 guard
    aw.shadowRoot.getElementById("scdraw-anim-save")?.click(); // OPFS catch
    const kInp = dom.document.createElement("input");
    dom.window.dispatchEvent(
      Object.assign(new MockEvent("keydown", { key: " ", bubbles: true }), {
        target: kInp,
      }),
    );
    await new Promise((r) => setTimeout(r, 5));
    aw.disconnectedCallback();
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

test("DOM: ShadowClawDrawAnimationWorkbench switches right capture/export tabs and ignores empty import", () => {
  const dom = installMockDom();
  try {
    const aw = dom.mount(ShadowClawDrawAnimationWorkbench, {
      tagName: "shadow-claw-draw-animation-workbench",
    });
    aw._setRightTab("capture");
    aw._setRightTab("export");
    const imp = aw.shadowRoot.getElementById("scdraw-anim-file-input");
    if (imp) {
      imp.files = [];
      imp.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    aw.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("DOM: ShadowClawDrawAnimationWorkbench catches rasterize-to-bitmap error", async () => {
  const dom = installMockDom();
  const origRast = scdraw.rasterizeAnimationToBitmap;
  try {
    scdraw.rasterizeAnimationToBitmap = async () => {
      throw new Error("rast fail");
    };
    const aw = dom.mount(ShadowClawDrawAnimationWorkbench, {
      tagName: "shadow-claw-draw-animation-workbench",
    });
    aw.shadowRoot.getElementById("scdraw-anim-rasterize")?.click();
    await new Promise((r) => setTimeout(r, 10));
    aw.disconnectedCallback();
  } finally {
    scdraw.rasterizeAnimationToBitmap = origRast;
    dom.cleanup();
  }
});

test("DOM: ShadowClawDrawAnimationWorkbench handles ResizeObserver missing contentRect and null fullscreen controller", () => {
  const dom = installMockDom();
  try {
    const wb = dom.mount(ShadowClawDrawAnimationWorkbench, {
      tagName: "shadow-claw-draw-animation-workbench",
    });
    for (const ro of dom.resizeObservers) ro._cb([{ target: wb }]);
    wb._fullscreenController = null;
    wb.toggleFullscreen();
    wb.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});
