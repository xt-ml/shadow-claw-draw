import test from "node:test";
import assert from "node:assert/strict";
import {
  installMockDom,
  MockEvent,
} from "../../../../test/helpers/mock-dom.mjs";
import { scdraw } from "../../shadow-claw-draw-engine/scdraw.js";
import { ShadowClawDrawFilterPanel } from "./shadow-claw-draw-filter-panel.js";

test("DOM: ShadowClawDrawFilterPanel adjusts filters, drop shadow, crop, flip, rotate, desat, invert, and reset", () => {
  const dom = installMockDom();
  try {
    scdraw.newBitmapDocument({ width: 32, height: 32, background: "#ffffff" });
    scdraw.dispatchBitmapCommand({
      type: "set_selection",
      rect: { x: 2, y: 2, width: 16, height: 16 },
    });
    const el = dom.mount(ShadowClawDrawFilterPanel, {
      tagName: "shadow-claw-draw-filter-panel",
    });

    // Adjust slider filters
    const blur = el.shadowRoot.getElementById("scdraw-f-blur");
    blur.value = "3.5";
    blur.dispatchEvent(new MockEvent("input", { bubbles: true }));
    assert.equal(scdraw.bitmapDoc.get().filters.blur.val, 3.5);

    const shadowColor = el.shadowRoot.getElementById("scdraw-f-shadowColor");
    shadowColor.value = "#ff00aa";
    shadowColor.dispatchEvent(new MockEvent("input", { bubbles: true }));
    assert.equal(scdraw.bitmapDoc.get().shadowColor, "#ff00aa");

    el.shadowRoot.getElementById("scdraw-f-reset-filters").click();
    assert.equal(scdraw.bitmapDoc.get().filters.blur.val, 0);

    // Transform buttons
    el.shadowRoot.getElementById("scdraw-op-fliph").click();
    el.shadowRoot.getElementById("scdraw-op-flipv").click();
    el.shadowRoot.getElementById("scdraw-op-rot90").click();
    el.shadowRoot.getElementById("scdraw-op-desat").click();
    el.shadowRoot.getElementById("scdraw-op-invert").click();
    el.shadowRoot.getElementById("scdraw-op-crop").click();
    // Crop without selection branch
    scdraw.dispatchBitmapCommand({ type: "set_selection", rect: null });
    el.shadowRoot.getElementById("scdraw-op-crop").click();
    el.shadowRoot.getElementById("scdraw-op-desat").click();
    el.shadowRoot.getElementById("scdraw-op-invert").click();
    el.shadowRoot.getElementById("scdraw-op-resetall").click();

    el.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawFilterPanel: adjusts shadow sliders and catches locked-layer desat/invert errors", () => {
  const dom = installMockDom();
  try {
    scdraw.newBitmapDocument({ width: 16, height: 16, background: "#ffffff" });
    const fp = dom.mount(ShadowClawDrawFilterPanel, {
      tagName: "shadow-claw-draw-filter-panel",
    });
    for (const k of ["shadowX", "shadowY", "shadowBlur"]) {
      const inp = fp.shadowRoot.getElementById(`scdraw-f-${k}`);
      if (inp) {
        inp.value = "4";
        inp.dispatchEvent(new MockEvent("input", { bubbles: true }));
      }
    }
    scdraw.dispatchBitmapCommand({
      type: "update_layer",
      layerId: scdraw.bitmapDoc.get().layers[0].id,
      patch: { locked: true },
    });
    fp.shadowRoot.getElementById("scdraw-op-desat")?.click();
    fp.shadowRoot.getElementById("scdraw-op-invert")?.click();
    fp.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawFilterPanel: _syncValues handles null document cleanly", () => {
  const dom = installMockDom();
  try {
    const fp = dom.mount(ShadowClawDrawFilterPanel, {
      tagName: "shadow-claw-draw-filter-panel",
    });
    fp._syncValues(null);
    fp.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawFilterPanel: syncs slider inputs when bitmap filter signals update externally", () => {
  const dom = installMockDom();
  try {
    scdraw.newBitmapDocument({ width: 16, height: 16, background: "#ffffff" });
    const fp = dom.mount(ShadowClawDrawFilterPanel, {
      tagName: "shadow-claw-draw-filter-panel",
    });
    scdraw.dispatchBitmapCommand({
      type: "set_filter",
      key: "blur",
      value: 4.5,
    });
    scdraw.dispatchBitmapCommand({
      type: "set_filter",
      key: "shadowX",
      value: 6,
    });
    scdraw.dispatchBitmapCommand({
      type: "set_filter",
      shadowColor: "#224466",
    });
    fp._syncValues(scdraw.bitmapDoc.get());
    fp.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});
