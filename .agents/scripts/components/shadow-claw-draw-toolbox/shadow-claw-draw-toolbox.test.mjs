import test from "node:test";
import assert from "node:assert/strict";
import {
  installMockDom,
  MockEvent,
} from "../../../../test/helpers/mock-dom.mjs";
import { scdraw } from "../../shadow-claw-draw-engine/scdraw.js";
import { ShadowClawDrawToolbox } from "./shadow-claw-draw-toolbox.js";

test("DOM: ShadowClawDrawToolbox switches modes, selects tools, swaps and edits colors", () => {
  const dom = installMockDom();
  try {
    const el = dom.mount(ShadowClawDrawToolbox, {
      tagName: "shadow-claw-draw-toolbox",
      attrs: { mode: "vector" },
    });

    const penBtn = el.shadowRoot.querySelector('button[data-tool="pen"]');
    assert.ok(penBtn);
    penBtn.click();
    assert.equal(scdraw.activeVectorTool.get(), "pen");

    const swapBtn =
      el.shadowRoot.querySelector("[data-action='swap']") ||
      el.shadowRoot.getElementById("scdraw-swap-colors");
    const prevFg = scdraw.fgColor.get();
    swapBtn?.click();
    assert.equal(scdraw.strokeColor.get(), prevFg);

    const fgInput = el.shadowRoot.getElementById("scdraw-fg-color");
    fgInput.value = "#ff5500";
    fgInput.dispatchEvent(new MockEvent("input", { bubbles: true }));
    assert.equal(scdraw.fgColor.get(), "#ff5500");

    const strokeInput = el.shadowRoot.getElementById("scdraw-stroke-color");
    strokeInput.value = "#112233";
    strokeInput.dispatchEvent(new MockEvent("input", { bubbles: true }));
    assert.equal(scdraw.strokeColor.get(), "#112233");

    // Switch to bitmap mode via attributeChangedCallback
    el.setAttribute("mode", "bitmap");
    const brushBtn = el.shadowRoot.querySelector('button[data-tool="brush"]');
    assert.ok(brushBtn);
    brushBtn.click();
    assert.equal(scdraw.activeBitmapTool.get(), "brush");

    el.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawToolbox: handles non-button click, bitmap color swap, and ignored attribute change", () => {
  const dom = installMockDom();
  try {
    const tb = dom.mount(ShadowClawDrawToolbox, {
      tagName: "shadow-claw-draw-toolbox",
      attrs: { mode: "bitmap" },
    });
    tb.attributeChangedCallback("other", "a", "b");
    tb.shadowRoot
      .querySelector(".scdraw-toolbox")
      ?.dispatchEvent(new MockEvent("click", { bubbles: true }));
    tb.shadowRoot.querySelector("[data-action='swap']")?.click();
    tb.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});
