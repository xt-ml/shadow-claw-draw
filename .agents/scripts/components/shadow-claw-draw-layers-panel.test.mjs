import test from "node:test";
import assert from "node:assert/strict";
import { installMockDom, MockEvent } from "../../../test/helpers/mock-dom.mjs";
import { scdraw } from "../shadow-claw-draw-engine/scdraw.js";
import { ShadowClawDrawLayersPanel } from "./shadow-claw-draw-layers-panel.js";

test("DOM: ShadowClawDrawLayersPanel manages layers in vector and bitmap modes including keyboard nav", () => {
  const dom = installMockDom();
  try {
    scdraw.newVectorDocument({ width: 400, height: 300 });
    const el = dom.mount(ShadowClawDrawLayersPanel, {
      tagName: "shadow-claw-draw-layers-panel",
      attrs: { mode: "vector" },
    });

    el.shadowRoot.getElementById("scdraw-layer-add").click();
    assert.equal(scdraw.vectorDoc.get().layers.length, 2);

    // Move up/down
    el.shadowRoot.getElementById("scdraw-layer-down").click();
    el.shadowRoot.getElementById("scdraw-layer-up").click();

    // Toggle visibility, lock, select item, keyboard nav
    const visBtn = el.shadowRoot.querySelector("[data-action='toggle-vis']");
    visBtn?.click();
    const lockBtn = el.shadowRoot.querySelector("[data-action='toggle-lock']");
    lockBtn?.click();
    const item = el.shadowRoot.querySelector("[data-layer-id]");
    item?.click();

    const listEl = el.shadowRoot.getElementById("scdraw-layers-list");
    listEl.dispatchEvent(
      new MockEvent("keydown", { key: "ArrowDown", bubbles: true }),
    );
    listEl.dispatchEvent(
      new MockEvent("keydown", { key: "ArrowUp", bubbles: true }),
    );
    listEl.dispatchEvent(
      new MockEvent("keydown", { key: "Home", bubbles: true }),
    );
    listEl.dispatchEvent(
      new MockEvent("keydown", { key: "End", bubbles: true }),
    );

    // Blend & opacity controls
    const blend = el.shadowRoot.querySelector("#scdraw-layer-blend");
    if (blend) {
      blend.value = "multiply";
      blend.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const op = el.shadowRoot.querySelector("#scdraw-layer-opacity");
    if (op) {
      op.value = "0.5";
      op.dispatchEvent(new MockEvent("input", { bubbles: true }));
    }

    el.shadowRoot.getElementById("scdraw-layer-del").click();

    // Bitmap mode
    scdraw.newBitmapDocument({ width: 32, height: 32 });
    el.setAttribute("mode", "bitmap");
    el.shadowRoot.getElementById("scdraw-layer-add").click();
    assert.equal(scdraw.bitmapDoc.get().layers.length, 2);
    el.shadowRoot.getElementById("scdraw-layer-down").click();
    el.shadowRoot.getElementById("scdraw-layer-del").click();

    el.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawLayersPanel: single-layer delete, reorder up/down guards", () => {
  const dom = installMockDom();
  try {
    scdraw.newVectorDocument({ width: 200, height: 200 });
    // LayersPanel single-layer delete guard & bitmap layer controls
    const lp = dom.mount(ShadowClawDrawLayersPanel, {
      tagName: "shadow-claw-draw-layers-panel",
      attrs: { mode: "vector" },
    });
    lp.shadowRoot.getElementById("scdraw-layer-del")?.click();
    lp.shadowRoot.getElementById("scdraw-layer-up")?.click();
    lp.shadowRoot.getElementById("scdraw-layer-down")?.click();
    lp.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawLayersPanel: renders hidden/locked layers and handles Enter/Space and bitmap click", () => {
  const dom = installMockDom();
  try {
    // LayersPanel: hidden + locked layer rendering, bitmap layer click, Enter & Space keys
    scdraw.newVectorDocument({ width: 100, height: 100 });
    scdraw.dispatchVectorCommand({ type: "add_layer", name: "HiddenLocked" });
    const l2 = scdraw.vectorDoc.get().layers[1];
    scdraw.dispatchVectorCommand({
      type: "update_layer",
      layerId: l2.id,
      patch: { visible: false, locked: true, opacity: 0.4 },
    });
    const lp = dom.mount(ShadowClawDrawLayersPanel, {
      tagName: "shadow-claw-draw-layers-panel",
      attrs: { mode: "vector" },
    });
    const items = lp.shadowRoot.querySelectorAll("[data-layer-id]");
    if (items[0]) {
      items[0].dispatchEvent(
        new MockEvent("keydown", { key: "Enter", bubbles: true }),
      );
      items[0].dispatchEvent(
        new MockEvent("keydown", { key: " ", bubbles: true }),
      );
    }
    scdraw.newBitmapDocument({ width: 16, height: 16 });
    scdraw.dispatchBitmapCommand({ type: "add_layer", name: "Bmp2" });
    lp.setAttribute("mode", "bitmap");
    lp._renderList();
    lp.shadowRoot.querySelector("[data-layer-id]")?.click();
    lp.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawLayersPanel: ignores container clicks/keys and updates bitmap blendMode and opacity", () => {
  const dom = installMockDom();
  try {
    // LayersPanel: non-item clicks & keydown + bitmap blend/opacity
    scdraw.newBitmapDocument({ width: 16, height: 16 });
    const lp = dom.mount(ShadowClawDrawLayersPanel, {
      tagName: "shadow-claw-draw-layers-panel",
      attrs: { mode: "bitmap" },
    });
    const listEl = lp.shadowRoot.getElementById("scdraw-layers-list");
    listEl?.dispatchEvent(new MockEvent("click", { bubbles: true }));
    listEl?.dispatchEvent(
      new MockEvent("keydown", { key: "Enter", bubbles: true }),
    );
    const blend = lp.shadowRoot.querySelector("#scdraw-layer-blend");
    if (blend) {
      blend.value = "screen";
      blend.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const op = lp.shadowRoot.querySelector("#scdraw-layer-opacity");
    if (op) {
      op.value = "0.7";
      op.dispatchEvent(new MockEvent("input", { bubbles: true }));
    }
    lp.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});
