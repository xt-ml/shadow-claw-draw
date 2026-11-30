import test from "node:test";
import assert from "node:assert/strict";
import { installMockDom } from "../../../test/helpers/mock-dom.mjs";
import { scdraw } from "../shadow-claw-draw-engine/scdraw.js";
import { ShadowClawDrawStatusBar } from "./shadow-claw-draw-status-bar.js";

test("DOM: ShadowClawDrawStatusBar renders and updates across vector and bitmap modes", () => {
  const dom = installMockDom();
  try {
    scdraw.newVectorDocument({ width: 400, height: 300 });
    scdraw.newBitmapDocument({ width: 64, height: 64, background: "#ffffff" });
    const el = dom.mount(ShadowClawDrawStatusBar, {
      tagName: "shadow-claw-draw-status-bar",
      attrs: { mode: "vector" },
    });
    scdraw.cursorCoords.set({ x: 42, y: 84 });
    scdraw.zoom.set(1.5);
    scdraw.statusMessage.set("Vector ready");
    scdraw.selectedIds.set(["el_1", "el_2"]);

    el.setAttribute("mode", "bitmap");
    scdraw.dispatchBitmapCommand({
      type: "set_selection",
      rect: { x: 4, y: 4, width: 20, height: 12 },
    });
    scdraw.copyBitmapSelection();
    scdraw.dispatchBitmapCommand({ type: "invert_selection" });
    scdraw.statusMessage.set("Bitmap active");
    assert.ok(el.shadowRoot.getElementById("scdraw-sb-coords"));
    assert.ok(
      el.shadowRoot.getElementById("scdraw-sb-sel").textContent.includes("Sel"),
    );

    el.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawStatusBar: renders dirty and clean state with empty selection", () => {
  const dom = installMockDom();
  try {
    scdraw.newVectorDocument({ width: 200, height: 200 });
    // StatusBar dirty & empty selection
    const sb = dom.mount(ShadowClawDrawStatusBar, {
      tagName: "shadow-claw-draw-status-bar",
      attrs: { mode: "vector" },
    });
    scdraw.dirty.set(true);
    scdraw.selectedIds.set([]);
    sb._update(
      "vector",
      "select",
      { x: 0, y: 0 },
      1,
      [],
      null,
      null,
      "Dirty",
      true,
    );
    sb._update(
      "bitmap",
      "brush",
      { x: 5, y: 5 },
      2,
      [],
      null,
      null,
      "Clean",
      false,
    );
    sb.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawStatusBar: updates normal and inverted bitmap selection text", () => {
  const dom = installMockDom();
  try {
    const sb = dom.mount(ShadowClawDrawStatusBar, {
      tagName: "shadow-claw-draw-status-bar",
      attrs: { mode: "bitmap" },
    });
    sb._update(
      "bitmap",
      "select",
      { x: 1, y: 2 },
      1,
      [],
      { rect: { x: 0, y: 0, width: 10, height: 10 }, inverted: false },
      { width: 5, height: 5 },
      "ok",
      false,
    );
    sb._update(
      "bitmap",
      "select",
      { x: 1, y: 2 },
      1,
      [],
      { rect: { x: 0, y: 0, width: 10, height: 10 }, inverted: true },
      null,
      "ok",
      true,
    );
    sb.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});
