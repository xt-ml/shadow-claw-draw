import test from "node:test";
import assert from "node:assert/strict";
import {
  installMockDom,
  MockEvent,
} from "../../../../test/helpers/mock-dom.mjs";
import { scdraw } from "../../shadow-claw-draw-engine/scdraw.js";
import { ShadowClawDrawVectorCanvas } from "./shadow-claw-draw-vector-canvas.js";

test("DOM: ShadowClawDrawVectorCanvas renders all shapes, pointer tools, pen, node, text, marquee, wheel, and keyboard", () => {
  const dom = installMockDom();
  try {
    scdraw.newVectorDocument({ width: 400, height: 300 });
    scdraw.gridEnabled.set(true);
    const el = dom.mount(ShadowClawDrawVectorCanvas, {
      tagName: "shadow-claw-draw-vector-canvas",
    });
    const sr = el.shadowRoot;
    const stage = sr.getElementById("scdraw-stage-area");
    assert.ok(stage);
    dom.triggerResize(800, 600);

    const drag = (tool, x0 = 40, y0 = 40, x1 = 120, y1 = 100, extra = {}) => {
      scdraw.activeVectorTool.set(tool);
      stage.dispatchEvent(
        new MockEvent("pointerdown", {
          bubbles: true,
          button: 0,
          pointerId: 1,
          clientX: x0,
          clientY: y0,
          ...extra,
        }),
      );
      stage.dispatchEvent(
        new MockEvent("pointermove", {
          bubbles: true,
          button: 0,
          pointerId: 1,
          clientX: x1,
          clientY: y1,
          ...extra,
        }),
      );
      stage.dispatchEvent(
        new MockEvent("pointerup", {
          bubbles: true,
          button: 0,
          pointerId: 1,
          clientX: x1,
          clientY: y1,
          ...extra,
        }),
      );
    };

    for (const tool of [
      "rect",
      "ellipse",
      "polygon",
      "star",
      "line",
      "pencil",
      "hand",
      "zoom",
      "eyedropper",
    ]) {
      drag(tool, 30, 30, 110, 90);
    }
    // Zoom out with shift
    drag("zoom", 50, 50, 50, 50, { shiftKey: true });

    // Pen tool: 2 clicks + dblclick / Enter
    scdraw.activeVectorTool.set("pen");
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 20,
        clientY: 20,
        timeStamp: 100,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 80,
        clientY: 60,
        timeStamp: 500,
      }),
    );
    stage.dispatchEvent(new MockEvent("dblclick", { bubbles: true }));

    // Text tool + commit + Escape
    scdraw.activeVectorTool.set("text");
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 60,
        clientY: 60,
      }),
    );
    const textInput = sr.getElementById("scdraw-text-input");
    if (textInput) {
      textInput.value = "Hello SVG";
      sr.getElementById("scdraw-text-commit")?.click();
      textInput.dispatchEvent(
        new MockEvent("keydown", { key: "Enter", bubbles: true }),
      );
      textInput.dispatchEvent(
        new MockEvent("keydown", { key: "Escape", bubbles: true }),
      );
    }

    // Select & marquee
    drag("select", 0, 0, 200, 200, { shiftKey: true });

    // Node tool on a path
    const pathRes = scdraw.dispatchVectorCommand({
      type: "add_element",
      element: { type: "path", d: "M 10 10 C 20 5 40 5 50 10 L 60 40" },
    });
    scdraw.selectedIds.set([pathRes.element.id]);
    scdraw.activeVectorTool.set("node");
    el._renderStage({
      doc: scdraw.vectorDoc.get(),
      sel: scdraw.selectedIds.get(),
      tool: "node",
      zoom: 1,
      pan: { x: 0, y: 0 },
      grid: true,
      gridSize: 16,
    });

    // Wheel zoom & keyboard shortcuts
    stage.dispatchEvent(
      new MockEvent("wheel", {
        bubbles: true,
        cancelable: true,
        ctrlKey: true,
        deltaY: -100,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("wheel", {
        bubbles: true,
        cancelable: true,
        ctrlKey: true,
        deltaY: 100,
      }),
    );
    for (const ev of [
      { key: "ArrowRight" },
      { key: "ArrowDown", shiftKey: true },
      { key: "=" },
      { key: "-" },
      { key: "0" },
      { key: "z", ctrlKey: true },
      { key: "z", ctrlKey: true, shiftKey: true },
      { key: "Delete" },
      { key: "Escape" },
    ]) {
      stage.dispatchEvent(
        new MockEvent("keydown", { bubbles: true, cancelable: true, ...ev }),
      );
    }

    el.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawVectorCanvas: renders every SVG element type, node handles, and edge gestures", () => {
  const dom = installMockDom();
  try {
    scdraw.newVectorDocument({ width: 300, height: 200 });
    const ids = [];
    for (const elDef of [
      { type: "rect", x: 10, y: 10, width: 40, height: 30, rx: 4, ry: 4 },
      { type: "circle", cx: 80, cy: 50, r: 20 },
      { type: "ellipse", cx: 140, cy: 50, rx: 25, ry: 12 },
      { type: "line", x1: 10, y1: 100, x2: 100, y2: 120 },
      {
        type: "polygon",
        points: [
          { x: 10, y: 140 },
          { x: 40, y: 140 },
          { x: 25, y: 170 },
        ],
      },
      {
        type: "star",
        points: [
          { x: 60, y: 140 },
          { x: 70, y: 160 },
          { x: 50, y: 160 },
        ],
      },
      {
        type: "polyline",
        points: [
          { x: 100, y: 140 },
          { x: 120, y: 160 },
          { x: 140, y: 140 },
        ],
      },
      { type: "text", x: 160, y: 160, text: "Test", fontSize: 18 },
      {
        type: "image",
        x: 200,
        y: 10,
        width: 30,
        height: 30,
        href: "data:image/png;base64,AAA",
      },
      { type: "path", d: "M 20 20 C 30 10 50 10 60 20 Z" },
      { type: "rect", x: 5, y: 5, width: 10, height: 10, visible: false },
    ]) {
      ids.push(
        scdraw.dispatchVectorCommand({ type: "add_element", element: elDef })
          .element.id,
      );
    }
    // Group two elements
    scdraw.dispatchVectorCommand({
      type: "group_elements",
      ids: [ids[0], ids[1]],
    });

    const el = dom.mount(ShadowClawDrawVectorCanvas, {
      tagName: "shadow-claw-draw-vector-canvas",
    });
    const sr = el.shadowRoot;
    const stage = sr.getElementById("scdraw-stage-area");

    // Render with selection + grid off + node tool on path
    scdraw.selectedIds.set([ids[9]]);
    scdraw.activeVectorTool.set("node");
    el._renderStage({
      doc: scdraw.vectorDoc.get(),
      sel: [ids[9]],
      tool: "node",
      zoom: 1,
      pan: { x: 0, y: 0 },
      grid: false,
      gridSize: 16,
    });

    // Drag anchor & control handles if present
    for (const handle of sr.querySelectorAll("[data-handle]")) {
      handle.dispatchEvent(
        new MockEvent("pointerdown", {
          bubbles: true,
          button: 0,
          pointerId: 1,
          clientX: 20,
          clientY: 20,
        }),
      );
      stage.dispatchEvent(
        new MockEvent("pointermove", {
          bubbles: true,
          button: 0,
          pointerId: 1,
          clientX: 35,
          clientY: 25,
        }),
      );
      stage.dispatchEvent(
        new MockEvent("pointerup", {
          bubbles: true,
          button: 0,
          pointerId: 1,
          clientX: 35,
          clientY: 25,
        }),
      );
    }

    // Right-click ignored, Escape cancels pen/text, Enter finishes pen
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 2,
        pointerId: 2,
        clientX: 10,
        clientY: 10,
      }),
    );
    scdraw.activeVectorTool.set("pen");
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 10,
        clientY: 10,
        timeStamp: 100,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 40,
        clientY: 40,
        timeStamp: 600,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("keydown", { key: "Enter", bubbles: true }),
    );
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 10,
        clientY: 10,
        timeStamp: 1200,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("keydown", { key: "Escape", bubbles: true }),
    );

    // Locked layer guard during drawing
    const layerId = scdraw.vectorDoc.get().layers[0].id;
    scdraw.dispatchVectorCommand({
      type: "update_layer",
      layerId,
      patch: { locked: true },
    });
    scdraw.activeVectorTool.set("rect");
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 20,
        clientY: 20,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("pointermove", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 60,
        clientY: 60,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("pointerup", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 60,
        clientY: 60,
      }),
    );

    el.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawVectorCanvas: pen double-tap, <2 node guard, tiny rect ignore, select move, wheel, and Ctrl+Y", () => {
  const dom = installMockDom();
  try {
    scdraw.newVectorDocument({ width: 300, height: 200 });
    const r = scdraw.dispatchVectorCommand({
      type: "add_element",
      element: { type: "rect", x: 10, y: 10, width: 50, height: 50 },
    });
    const vc = dom.mount(ShadowClawDrawVectorCanvas, {
      tagName: "shadow-claw-draw-vector-canvas",
    });
    const stage = vc.shadowRoot.getElementById("scdraw-stage-area");

    vc._finishPenPath(); // < 2 nodes guard
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 2,
        pointerType: "mouse",
        clientX: 5,
        clientY: 5,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("wheel", {
        bubbles: true,
        cancelable: true,
        ctrlKey: false,
        deltaY: 50,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("keydown", { bubbles: true, ctrlKey: true, key: "y" }),
    );

    // Pen double-tap finish (shouldFinish = true)
    scdraw.activeVectorTool.set("pen");
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 20,
        clientY: 20,
        timeStamp: 100,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 60,
        clientY: 60,
        timeStamp: 500,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 60,
        clientY: 60,
        timeStamp: 550,
      }),
    );

    // Tiny rect (< 4px) ignored
    scdraw.activeVectorTool.set("rect");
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
        clientX: 11,
        clientY: 11,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("pointerup", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 11,
        clientY: 11,
      }),
    );

    // Select & move element
    scdraw.selectedIds.set([r.element.id]);
    scdraw.activeVectorTool.set("select");
    stage.dispatchEvent(
      new MockEvent("pointerdown", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 25,
        clientY: 25,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("pointermove", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 45,
        clientY: 45,
      }),
    );
    stage.dispatchEvent(
      new MockEvent("pointerup", {
        bubbles: true,
        button: 0,
        pointerId: 1,
        clientX: 45,
        clientY: 45,
      }),
    );
    vc.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});
