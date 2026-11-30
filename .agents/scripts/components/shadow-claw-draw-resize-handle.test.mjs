import test from "node:test";
import {
  clampSize,
  computeKeyboardResize,
  getResizeHandleAriaAttributes as getAriaAttributes,
} from "shadow-claw/components/shadow-claw-resize-handle";
import assert from "node:assert/strict";
import {
  installMockDom,
  MockCustomEvent,
} from "../../../test/helpers/mock-dom.mjs";
import { ShadowClawDrawResizeHandle } from "./shadow-claw-draw-resize-handle.js";

test("DOM: ShadowClawDrawResizeHandle forwards shadow-claw-resize events to scdraw-resize", () => {
  const dom = installMockDom();
  try {
    const el = dom.mount(ShadowClawDrawResizeHandle, {
      tagName: "shadow-claw-draw-resize-handle",
      attrs: { orientation: "vertical", value: "240", min: "160", max: "400" },
    });
    const received = [];
    el.addEventListener("scdraw-resize", (e) =>
      received.push(["resize", e.detail]),
    );
    el.addEventListener("scdraw-resize-end", (e) =>
      received.push(["end", e.detail]),
    );

    el.dispatchEvent(
      new MockCustomEvent("shadow-claw-resize", {
        detail: { value: 280 },
        bubbles: true,
      }),
    );
    el.dispatchEvent(
      new MockCustomEvent("shadow-claw-resize-end", {
        detail: { value: 280 },
        bubbles: true,
      }),
    );
    assert.equal(received.length, 2);
    assert.equal(received[0][0], "resize");
    assert.equal(received[1][0], "end");
    el.disconnectedCallback?.();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawResizeHandle: connectedCallback exits safely when host lacks addEventListener", () => {
  const rh = new ShadowClawDrawResizeHandle();
  rh.connectedCallback();
  assert.ok(true);
});

test("Resize Handle helpers: clampSize, computeKeyboardResize, and getAriaAttributes", () => {
  assert.equal(clampSize(50, 120, 480), 120);
  assert.equal(clampSize(600, 120, 480), 480);
  assert.equal(clampSize(240, 120, 480), 240);

  assert.equal(
    computeKeyboardResize("ArrowRight", false, 200, 100, 500, 10, false),
    210,
  );
  assert.equal(
    computeKeyboardResize("ArrowRight", true, 200, 100, 500, 10, false),
    250,
  );
  assert.equal(
    computeKeyboardResize("ArrowLeft", false, 200, 100, 500, 10, true),
    210,
  );
  assert.equal(
    computeKeyboardResize("Home", false, 200, 100, 500, 10, false),
    100,
  );
  assert.equal(
    computeKeyboardResize("End", false, 200, 100, 500, 10, false),
    500,
  );

  const aria = getAriaAttributes("vertical", 260, 150, 450, "Resize Inspector");
  assert.equal(aria.role, "separator");
  assert.equal(aria["aria-orientation"], "vertical");
  assert.equal(aria["aria-valuenow"], "260");
  assert.equal(aria["aria-label"], "Resize Inspector");
});
