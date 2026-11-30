import test from "node:test";
import assert from "node:assert/strict";
import {
  installMockDom,
  MockEvent,
} from "../../../../test/helpers/mock-dom.mjs";
import { scdraw } from "../../shadow-claw-draw-engine/scdraw.js";
import { ShadowClawDrawBitmapCanvas } from "./shadow-claw-draw-bitmap-canvas.js";

test("DOM: ShadowClawDrawBitmapCanvas painting, fill, select, move, picker, pan, drag-drop, and keyboard shortcuts", async () => {
  const dom = installMockDom();
  try {
    scdraw.newBitmapDocument({ width: 64, height: 64, background: "#ffffff" });
    const el = dom.mount(ShadowClawDrawBitmapCanvas, {
      tagName: "shadow-claw-draw-bitmap-canvas",
    });
    const sr = el.shadowRoot;
    const stage = sr.getElementById("scdraw-bmp-stage-wrap");
    assert.ok(stage);
    dom.triggerResize(600, 400);

    const strokeTool = (tool, x0 = 10, y0 = 10, x1 = 30, y1 = 30) => {
      scdraw.activeBitmapTool.set(tool);
      stage.dispatchEvent(
        new MockEvent("pointerdown", {
          bubbles: true,
          button: 0,
          pointerId: 1,
          clientX: x0,
          clientY: y0,
          pressure: 0.8,
        }),
      );
      stage.dispatchEvent(
        new MockEvent("pointermove", {
          bubbles: true,
          button: 0,
          pointerId: 1,
          clientX: x1,
          clientY: y1,
          pressure: 0.8,
        }),
      );
      stage.dispatchEvent(
        new MockEvent("pointerup", {
          bubbles: true,
          button: 0,
          pointerId: 1,
          clientX: x1,
          clientY: y1,
        }),
      );
    };

    for (const tool of [
      "brush",
      "pencil",
      "eraser",
      "fill",
      "eyedropper",
      "move",
      "hand",
      "select",
    ]) {
      strokeTool(tool, 10, 10, 40, 40);
    }
    // Drag inside selection to move selection
    strokeTool("select", 20, 20, 30, 30);

    // Keyboard shortcuts
    for (const ev of [
      { key: "a", ctrlKey: true },
      { key: "i", ctrlKey: true },
      { key: "c", ctrlKey: true },
      { key: "c", ctrlKey: true, shiftKey: true },
      { key: "x", ctrlKey: true },
      { key: "v", ctrlKey: true },
      { key: "v", ctrlKey: true, shiftKey: true },
      { key: "ArrowRight" },
      { key: "ArrowDown", shiftKey: true },
      { key: "Delete" },
      { key: "Enter" },
      { key: "Escape" },
      { key: "a", ctrlKey: true, shiftKey: true },
      { key: "z", ctrlKey: true },
      { key: "z", ctrlKey: true, shiftKey: true },
    ]) {
      stage.dispatchEvent(
        new MockEvent("keydown", { bubbles: true, cancelable: true, ...ev }),
      );
    }

    // Drag/drop image
    stage.dispatchEvent(
      new MockEvent("dragover", { bubbles: true, cancelable: true }),
    );
    const imgFile = new Blob([new Uint8Array([1, 2, 3])], {
      type: "image/png",
    });
    imgFile.name = "pic.png";
    await el._importDroppedImage(imgFile);

    el.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawBitmapCanvas: inverted selection, right-click, locked layer, non-image drop, wheel", async () => {
  const dom = installMockDom();
  try {
    scdraw.newBitmapDocument({ width: 32, height: 32, background: "#ffffff" });
    scdraw.dispatchBitmapCommand({
      type: "set_selection",
      rect: { x: 4, y: 4, width: 12, height: 12 },
    });
    scdraw.dispatchBitmapCommand({ type: "invert_selection" });

    const el = dom.mount(ShadowClawDrawBitmapCanvas, {
      tagName: "shadow-claw-draw-bitmap-canvas",
    });
    const stage = el.shadowRoot.getElementById("scdraw-bmp-stage-wrap");

    // Redraw with inverted selection + brush cursor
    scdraw.activeBitmapTool.set("brush");
    stage.dispatchEvent(
      new MockEvent("pointermove", { bubbles: true, clientX: 10, clientY: 10 }),
    );
    stage.dispatchEvent(new MockEvent("pointerleave", { bubbles: true }));
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 2,
        pointerId: 2,
        clientX: 10,
        clientY: 10,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("wheel", {
        bubbles: true,
        cancelable: true,
        ctrlKey: true,
        deltaY: -50,
      }),
    );

    // Locked layer guard
    const layerId = scdraw.bitmapDoc.get().layers[0].id;
    scdraw.dispatchBitmapCommand({
      type: "update_layer",
      layerId,
      patch: { locked: true },
    });
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 10,
        clientY: 10,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("pointermove", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 20,
        clientY: 20,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("pointerup", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 20,
        clientY: 20,
      }),
    );

    // Non-image drop ignored
    const txt = new Blob(["hello"], { type: "text/plain" });
    txt.name = "notes.txt";
    await el._importDroppedImage(txt);
    stage.dispatchEvent(
      new MockEvent("drop", {
        bubbles: true,
        cancelable: true,
        dataTransfer: { files: [txt] },
      }),
    );

    el.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawBitmapCanvas: pen pressure strokes, mouse right-click, input keydown ignore, and null drop", async () => {
  const dom = installMockDom();
  try {
    // BitmapCanvas edge branches
    scdraw.newBitmapDocument({ width: 32, height: 32, background: "#ffffff" });
    const bc = dom.mount(ShadowClawDrawBitmapCanvas, {
      tagName: "shadow-claw-draw-bitmap-canvas",
    });
    const stage = bc.shadowRoot.getElementById("scdraw-bmp-stage-wrap");
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 2,
        pointerType: "mouse",
        clientX: 5,
        clientY: 5,
      }),
    );
    scdraw.activeBitmapTool.set("brush");
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerType: "pen",
        pressure: 0.7,
        pointerId: 1,
        clientX: 8,
        clientY: 8,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("pointermove", {
        bubbles: true,
        button: 0,
        pointerType: "pen",
        pressure: 0.7,
        pointerId: 1,
        clientX: 16,
        clientY: 16,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("pointerup", {
        bubbles: true,
        button: 0,
        pointerType: "pen",
        pointerId: 1,
        clientX: 16,
        clientY: 16,
      }),
    );
    // keydown on input element ignored
    const inp = dom.document.createElement("input");
    stage.appendChild(inp);
    inp.dispatchEvent(
      new MockEvent("keydown", { key: "Delete", bubbles: true }),
    );
    await bc._importDroppedImage(null);
    bc.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawBitmapCanvas: handles Arrow nudge and Delete keys with active selection", () => {
  const dom = installMockDom();
  try {
    scdraw.newBitmapDocument({ width: 32, height: 32, background: "#ffffff" });
    scdraw.dispatchBitmapCommand({
      type: "set_selection",
      rect: { x: 4, y: 4, width: 12, height: 12 },
    });
    const bc = dom.mount(ShadowClawDrawBitmapCanvas, {
      tagName: "shadow-claw-draw-bitmap-canvas",
    });
    const bStage = bc.shadowRoot.getElementById("scdraw-bmp-stage-wrap");
    bStage.dispatchEvent(
      new MockEvent("keydown", {
        key: "ArrowUp",
        bubbles: true,
        cancelable: true,
      }),
    );
    bStage.dispatchEvent(
      new MockEvent("keydown", {
        key: "ArrowLeft",
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    bStage.dispatchEvent(
      new MockEvent("keydown", {
        key: "Delete",
        bubbles: true,
        cancelable: true,
      }),
    );
    bc.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawBitmapCanvas: catches locked-layer clipboard shortcuts and ignores Escape without selection", () => {
  const dom = installMockDom();
  try {
    scdraw.newBitmapDocument({ width: 16, height: 16, background: "#ffffff" });
    scdraw.bitmapClipboard.set(null);
    scdraw.dispatchBitmapCommand({
      type: "update_layer",
      layerId: scdraw.bitmapDoc.get().layers[0].id,
      patch: { locked: true },
    });
    const bc = dom.mount(ShadowClawDrawBitmapCanvas, {
      tagName: "shadow-claw-draw-bitmap-canvas",
    });
    const bStage = bc.shadowRoot.getElementById("scdraw-bmp-stage-wrap");
    for (const ev of [
      { key: "x", ctrlKey: true },
      { key: "v", ctrlKey: true },
      { key: "v", ctrlKey: true, shiftKey: true },
      { key: "c", ctrlKey: true },
      { key: "Escape" },
    ]) {
      bStage.dispatchEvent(
        new MockEvent("keydown", { bubbles: true, cancelable: true, ...ev }),
      );
    }
    bc.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});
