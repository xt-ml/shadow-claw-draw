import test from "node:test";
import { createMockOpfsRoot } from "../../../test/helpers/mock-opfs.mjs";
import { scdraw } from "../shadow-claw-draw-engine/scdraw.js";
import assert from "node:assert/strict";
import { installMockDom } from "../../../test/helpers/mock-dom.mjs";
import { handleToolDispatch } from "./handle-tool-dispatch.js";
import { registerNativeWebMcp } from "./register-native-web-mcp.js";
import { restoreVectorStudioIfDefaultPages } from "./restore-vector-studio-if-default-pages.js";
import { resetMockWorkspaceFsStorage as resetMockFsStorage } from "shadow-claw/utils/workspace-fs";
test("Adapter: handleToolDispatch executes Pass 1 Vector tools and OPFS save/load/list", async () => {
  resetMockFsStorage();

  const status = await handleToolDispatch("scdraw_get_status", {});
  assert.ok(status);
  assert.equal(typeof status.revision, "number");

  const created = await handleToolDispatch("scdraw_new_vector", {
    width: 600,
    height: 400,
    background: "#ffffff",
    name: "Test Icon",
  });
  assert.equal(created.ok, true);

  const layerRes = await handleToolDispatch("scdraw_manage_layer", {
    action: "add",
    name: "Accents",
  });
  assert.equal(layerRes.ok, true);
  const layerId = layerRes.layer.id;

  const addedRect = await handleToolDispatch("scdraw_add_shape", {
    type: "rect",
    layerId,
    x: 40,
    y: 40,
    width: 120,
    height: 90,
    rx: 12,
    fill: "#38bdf8",
  });
  assert.equal(addedRect.ok, true);
  const rectId = addedRect.element.id;

  const addedStar = await handleToolDispatch("scdraw_add_shape", {
    type: "star",
    layerId,
    cx: 300,
    cy: 200,
    outerRadius: 60,
    innerRadius: 25,
    pointsCount: 5,
    fill: "#f59e0b",
  });
  assert.equal(addedStar.ok, true);

  const updated = await handleToolDispatch("scdraw_update_element", {
    id: rectId,
    patch: { width: 160, fill: "#0284c7" },
  });
  assert.equal(updated.element.width, 160);

  const transformed = await handleToolDispatch("scdraw_transform_elements", {
    action: "move",
    ids: [rectId],
    dx: 10,
    dy: 15,
  });
  assert.equal(transformed.ok, true);

  const exported = await handleToolDispatch("scdraw_export_svg", {});
  assert.ok(exported.svg.includes("<svg"));
  assert.ok(exported.svg.includes("<polygon"));

  const saved = await handleToolDispatch("scdraw_save_file", {
    filename: "test-icon.svg",
    format: "svg",
  });
  assert.equal(saved.ok, true);

  const listed = await handleToolDispatch("scdraw_list_files", {});
  assert.ok(listed.files.some((f) => f.name === "test-icon.svg"));

  await handleToolDispatch("scdraw_new_vector", { width: 200, height: 200 });
  const loaded = await handleToolDispatch("scdraw_load_file", {
    filename: "test-icon.svg",
  });
  assert.equal(loaded.ok, true);

  const vecJson = await handleToolDispatch("scdraw_get_vector", {
    view: "json",
  });
  assert.equal(vecJson.width, 600);

  const vecSvg = await handleToolDispatch("scdraw_get_vector", { view: "svg" });
  assert.ok(vecSvg.svg.includes("<svg"));

  const delRes = await handleToolDispatch("scdraw_delete_elements", {
    ids: [rectId],
  });
  assert.equal(delRes.ok, true);

  const undoRes = await handleToolDispatch("scdraw_undo", {});
  assert.equal(undoRes.ok, true);

  const redoRes = await handleToolDispatch("scdraw_redo", {});
  assert.equal(redoRes.ok, true);

  const impRes = await handleToolDispatch("scdraw_import_svg", {
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="#ef4444"/></svg>',
  });
  assert.equal(impRes.ok, true);
  assert.equal(impRes.elementCount, 1);
});

test("Adapter: registerNativeWebMcp registers tools on document.modelContext", async () => {
  const registered = [];
  const prevDoc = globalThis.document;
  globalThis.document = {
    modelContext: {
      registerTool(def) {
        registered.push(def);
      },
    },
  };
  try {
    await registerNativeWebMcp();
    assert.ok(registered.length >= 36);
    assert.ok(registered.some((t) => t.name === "scdraw_add_shape"));
    assert.ok(registered.some((t) => t.name === "scdraw_bitmap_set_filter"));
  } finally {
    globalThis.document = prevDoc;
  }
});

test("Adapter: handleToolDispatch executes Pass 2 Bitmap and Vector<->Bitmap bridge tools", async () => {
  const newBmp = await handleToolDispatch("scdraw_new_bitmap", {
    width: 64,
    height: 48,
    background: "#ffffff",
    name: "Sprite Sheet",
  });
  assert.equal(newBmp.ok, true);

  const layerRes = await handleToolDispatch("scdraw_bitmap_manage_layer", {
    action: "add",
    name: "Ink",
    blendMode: "multiply",
  });
  assert.equal(layerRes.ok, true);
  const inkId = layerRes.layer.id;

  const strokeRes = await handleToolDispatch("scdraw_bitmap_draw_stroke", {
    layerId: inkId,
    tool: "brush",
    size: 6,
    color: "#38bdf8",
    points: [
      { x: 10, y: 10 },
      { x: 30, y: 20 },
    ],
  });
  assert.equal(strokeRes.ok, true);

  const fillRes = await handleToolDispatch("scdraw_bitmap_fill", {
    layerId: inkId,
    x: 2,
    y: 2,
    color: "#f59e0b",
    tolerance: 20,
  });
  assert.equal(fillRes.ok, true);

  const filterRes = await handleToolDispatch("scdraw_bitmap_set_filter", {
    key: "brightness",
    value: 1.4,
    shadowColor: "#111827",
  });
  assert.equal(filterRes.ok, true);

  const txRes = await handleToolDispatch("scdraw_bitmap_transform", {
    action: "rotate_90",
  });
  assert.equal(txRes.ok, true);
  assert.equal(txRes.width, 48);
  assert.equal(txRes.height, 64);

  const bmpStatus = await handleToolDispatch("scdraw_get_bitmap_status", {});
  assert.equal(bmpStatus.width, 48);
  assert.equal(bmpStatus.filters.brightness.val, 1.4);

  // Save/export PNG fallback in Node without DOM canvas works via tiny PNG/mock or FakeCanvas
  const prevDoc = globalThis.document;
  const { FakeCanvasElement } =
    await import("../../../test/helpers/fake-canvas-context.mjs");
  globalThis.document = {
    createElement(tag) {
      if (tag === "canvas") return new FakeCanvasElement(48, 64);
      return {};
    },
  };
  try {
    const pngRes = await handleToolDispatch("scdraw_export_png", {});
    assert.equal(pngRes.ok, true);
    assert.ok(pngRes.dataUrl.startsWith("data:image/png;base64,"));

    const embedRes = await handleToolDispatch("scdraw_embed_bitmap_in_vector", {
      layerName: "Embedded Sprite",
    });
    assert.equal(embedRes.ok, true);

    const rastRes = await handleToolDispatch(
      "scdraw_rasterize_vector_to_bitmap",
      {
        layerName: "Rasterized Layer",
      },
    );
    assert.equal(rastRes.ok, true);
  } finally {
    globalThis.document = prevDoc;
  }
});

test("Adapter: scdraw_bitmap_selection executes set, all, invert, fill_pixels, delete_pixels, cut, copy, copy_merged, paste, clear and status reports layer offsets", async () => {
  await handleToolDispatch("scdraw_new_bitmap", {
    width: 32,
    height: 24,
    background: "#ffffff",
    name: "Sel Tool Test",
  });

  // Set selection
  const setRes = await handleToolDispatch("scdraw_bitmap_selection", {
    action: "set",
    rect: { x: 4, y: 4, width: 10, height: 8 },
  });
  assert.equal(setRes.ok, true);
  assert.deepEqual(setRes.selection, {
    x: 4,
    y: 4,
    width: 10,
    height: 8,
    inverted: false,
  });

  // Fill selection
  const fillRes = await handleToolDispatch("scdraw_bitmap_selection", {
    action: "fill_pixels",
    color: "#38bdf8",
  });
  assert.equal(fillRes.ok, true);
  assert.equal(fillRes.pixelsFilled, 80);

  // Copy
  const copyRes = await handleToolDispatch("scdraw_bitmap_selection", {
    action: "copy",
  });
  assert.equal(copyRes.ok, true);
  assert.equal(copyRes.width, 10);
  assert.equal(copyRes.height, 8);

  // Copy merged
  const mergedRes = await handleToolDispatch("scdraw_bitmap_selection", {
    action: "copy_merged",
  });
  assert.equal(mergedRes.ok, true);
  assert.equal(mergedRes.width, 10);

  // Invert selection -> Delete pixels -> Cut
  const invRes = await handleToolDispatch("scdraw_bitmap_selection", {
    action: "invert",
  });
  assert.equal(invRes.selection.inverted, true);

  const invBack = await handleToolDispatch("scdraw_bitmap_selection", {
    action: "invert",
  });
  assert.equal(invBack.selection.inverted, false);

  const cutRes = await handleToolDispatch("scdraw_bitmap_selection", {
    action: "cut",
  });
  assert.equal(cutRes.ok, true);
  assert.equal(cutRes.pixelsCleared, 80);

  // Paste as new layer at (14, 10)
  const pasteRes = await handleToolDispatch("scdraw_bitmap_selection", {
    action: "paste",
    x: 14,
    y: 10,
    pasteMode: "new_layer",
  });
  assert.equal(pasteRes.ok, true);
  assert.equal(pasteRes.layer.offsetX, 14);
  assert.equal(pasteRes.layer.offsetY, 10);

  // Select All + Delete pixels + Clear
  const allRes = await handleToolDispatch("scdraw_bitmap_selection", {
    action: "all",
  });
  assert.equal(allRes.selection.width, 32);
  assert.equal(allRes.selection.height, 24);

  const delRes = await handleToolDispatch("scdraw_bitmap_selection", {
    action: "delete_pixels",
  });
  assert.equal(delRes.ok, true);

  const clearRes = await handleToolDispatch("scdraw_bitmap_selection", {
    action: "clear",
  });
  assert.equal(clearRes.selection, null);

  const status = await handleToolDispatch("scdraw_get_bitmap_status", {});
  assert.equal(status.hasClipboard, true);
  assert.deepEqual(status.clipboard, { width: 10, height: 8 });
  assert.equal(status.selection, null);
  assert.equal(typeof status.layers[1].offsetX, "number");
  assert.equal(typeof status.layers[1].offsetY, "number");
  assert.equal(typeof status.layers[1].width, "number");
  assert.equal(typeof status.layers[1].height, "number");
});

test("Adapter: Animation Studio tools execute end-to-end (new, frame CRUD, tween, trim, playback, capture, export)", async () => {
  await handleToolDispatch("scdraw_new_vector", { width: 120, height: 120 });
  await handleToolDispatch("scdraw_add_shape", {
    type: "circle",
    cx: 30,
    cy: 60,
    r: 12,
  });

  const created = await handleToolDispatch("scdraw_new_animation", {
    mode: "vector",
    width: 120,
    height: 120,
    fps: 12,
    name: "Tool Anim",
  });
  assert.equal(created.ok, true);
  assert.equal(created.mode, "vector");

  const cap = await handleToolDispatch("scdraw_animation_capture_studio", {
    source: "vector",
    name: "Captured",
  });
  assert.equal(cap.ok, true);

  const dup = await handleToolDispatch("scdraw_animation_manage_frame", {
    action: "duplicate",
    frameIndex: 1,
  });
  assert.equal(dup.ok, true);

  const tween = await handleToolDispatch("scdraw_animation_tween", {
    fromIndex: 1,
    toIndex: 2,
    steps: 2,
    easing: "ease-in-out",
  });
  assert.equal(tween.ok, true);
  assert.equal(tween.insertedCount, 2);

  const trim = await handleToolDispatch("scdraw_animation_trim", {
    trimStart: 1,
    trimEnd: 4,
    apply: true,
  });
  assert.equal(trim.ok, true);

  const pb = await handleToolDispatch("scdraw_animation_playback", {
    action: "set_timing",
    fps: 24,
    loopMode: "pingpong",
  });
  assert.equal(pb.ok, true);

  const svgOut = await handleToolDispatch("scdraw_export_animated_svg", {
    engine: "smil",
    interpolate: true,
  });
  assert.equal(svgOut.ok, true);
  assert.match(svgOut.svg, /data-shadow-claw-draw-animation="true"/);

  const animStatus = await handleToolDispatch(
    "scdraw_get_animation_status",
    {},
  );
  assert.equal(animStatus.fps, 24);
  assert.equal(animStatus.loopMode, "pingpong");
  assert.equal(animStatus.frameCount, 4);
});

test("Adapter: restoreVectorStudioIfDefaultPages replaces default ShadowClaw Pages fallback with Vector Studio workbench", async () => {
  const origDocument = globalThis.document;
  const createdElements = [];
  const makeEl = (tag) => {
    const attrs = {};
    const children = [];
    const el = {
      tagName: tag.toUpperCase(),
      className: "",
      children,
      setAttribute(k, v) {
        attrs[k] = v;
      },
      getAttribute(k) {
        return attrs[k];
      },
      appendChild(c) {
        children.push(c);
        return c;
      },
    };
    createdElements.push(el);
    return el;
  };

  let replacedWith = null;
  globalThis.document = {
    title: "ShadowClaw Pages - ShadowClaw Draw",
    createElement: makeEl,
  };

  try {
    const container = {
      textContent:
        "Welcome to ShadowClaw Pages This is the default static page for your workspace.",
      querySelector(sel) {
        if (sel === "article h2") {
          return { textContent: "Welcome to ShadowClaw Pages" };
        }
        return null;
      },
      replaceChildren(...nodes) {
        replacedWith = nodes;
      },
    };

    const restored = restoreVectorStudioIfDefaultPages(container);
    assert.equal(restored, true);

    assert.ok(Array.isArray(replacedWith) && replacedWith.length === 1);
    assert.equal(replacedWith[0].className, "scdraw-workbench-page");
    assert.equal(replacedWith[0].getAttribute("data-no-swipe"), "true");
    assert.equal(replacedWith[0].getAttribute("data-no-nav"), "true");
    assert.equal(replacedWith[0].children.length, 1);
    assert.equal(
      replacedWith[0].children[0].tagName,
      "SHADOW-CLAW-DRAW-VECTOR-WORKBENCH",
    );
    // pageFrontmatter.set() is intentionally NOT called — doing so writes a
    // signal that triggers shadow-claw-pages to re-render, which calls
    // init(container) again, causing an infinite restore loop.
    assert.equal(globalThis.document.title, "ShadowClaw Draw — Vector Studio");
  } finally {
    globalThis.document = origDocument;
  }
});

test("Adapter: handleToolDispatch covers all 36 tools and error branches", async () => {
  const dom = installMockDom();
  try {
    // Vector tools
    await handleToolDispatch("scdraw_new_vector", { width: 300, height: 200 });
    assert.ok((await handleToolDispatch("scdraw_get_status")).studio);
    assert.ok(
      (
        await handleToolDispatch("scdraw_get_vector", { view: "svg" })
      ).svg.includes("<svg"),
    );
    assert.ok(
      (await handleToolDispatch("scdraw_get_vector", { view: "json" })).layers,
    );
    assert.ok(
      (
        await handleToolDispatch("scdraw_export_svg", {
          includeBackgroundRect: true,
        })
      ).svg.includes("<svg"),
    );

    const added1 = await handleToolDispatch("scdraw_add_shape", {
      type: "rect",
      x: 10,
      y: 10,
      width: 40,
      height: 30,
    });
    const added2 = await handleToolDispatch("scdraw_add_shape", {
      type: "circle",
      cx: 80,
      cy: 80,
      r: 20,
    });
    const id1 = added1.element.id;
    const id2 = added2.element.id;
    await handleToolDispatch("scdraw_update_element", {
      id: id1,
      patch: { fill: "#ff0000" },
    });
    await handleToolDispatch("scdraw_update_element", { id: id1 });

    // Layer actions + error
    const addedLayer = await handleToolDispatch("scdraw_manage_layer", {
      action: "add",
      name: "L2",
    });
    await handleToolDispatch("scdraw_manage_layer", {
      action: "update",
      layerId: addedLayer.layer.id,
      patch: { opacity: 0.7 },
    });
    await handleToolDispatch("scdraw_manage_layer", {
      action: "reorder",
      layerId: addedLayer.layer.id,
      toIndex: 0,
    });
    await handleToolDispatch("scdraw_manage_layer", {
      action: "remove",
      layerId: addedLayer.layer.id,
    });
    await assert.rejects(
      () => handleToolDispatch("scdraw_manage_layer", { action: "bad" }),
      /Unknown layer action/,
    );

    // Transform actions + error
    await handleToolDispatch("scdraw_transform_elements", {
      action: "move",
      ids: [id1],
      dx: 5,
      dy: 5,
    });
    await handleToolDispatch("scdraw_transform_elements", {
      action: "transform",
      ids: [id1],
      rotate: 15,
      scaleX: 1.2,
      scaleY: 1.2,
    });
    await handleToolDispatch("scdraw_transform_elements", {
      action: "align",
      ids: [id1, id2],
      align: "left",
      relativeTo: "canvas",
    });
    await handleToolDispatch("scdraw_transform_elements", {
      action: "distribute",
      ids: [id1, id2],
      axis: "horizontal",
    });
    const grp = await handleToolDispatch("scdraw_transform_elements", {
      action: "group",
      ids: [id1, id2],
      name: "G",
    });
    await handleToolDispatch("scdraw_transform_elements", {
      action: "z_order",
      ids: [grp.group.id],
      zAction: "bring_to_front",
    });
    await handleToolDispatch("scdraw_transform_elements", {
      action: "ungroup",
      id: grp.group.id,
    });
    await assert.rejects(
      () => handleToolDispatch("scdraw_transform_elements", { action: "bad" }),
      /Unknown transform action/,
    );

    await handleToolDispatch("scdraw_delete_elements", { ids: [id2] });
    await handleToolDispatch("scdraw_delete_elements", {});
    await handleToolDispatch("scdraw_undo");
    await handleToolDispatch("scdraw_redo");
    await handleToolDispatch("scdraw_import_svg", {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><rect x="1" y="1" width="10" height="10"/></svg>',
    });

    // Bitmap tools
    await handleToolDispatch("scdraw_new_bitmap", {
      width: 32,
      height: 32,
      background: "#ffffff",
    });
    assert.ok((await handleToolDispatch("scdraw_get_bitmap_status")).layers);
    await handleToolDispatch("scdraw_bitmap_draw_stroke", {
      points: [
        { x: 2, y: 2 },
        { x: 10, y: 10 },
      ],
    });
    await handleToolDispatch("scdraw_bitmap_fill", { x: 4, y: 4 });
    await handleToolDispatch("scdraw_bitmap_set_filter", {
      key: "blur",
      value: 2,
    });
    await handleToolDispatch("scdraw_bitmap_set_filter", { reset: true });
    await handleToolDispatch("scdraw_bitmap_transform", { action: "flip_h" });
    await handleToolDispatch("scdraw_bitmap_transform", {
      action: "rotate_ccw",
    });
    await handleToolDispatch("scdraw_bitmap_transform", { action: "reset" });

    // Bitmap layer actions + error
    const bl = await handleToolDispatch("scdraw_bitmap_manage_layer", {
      action: "add",
      name: "Top",
    });
    await handleToolDispatch("scdraw_bitmap_manage_layer", {
      action: "update",
      layerId: bl.layer.id,
      patch: { opacity: 0.5 },
    });
    await handleToolDispatch("scdraw_bitmap_manage_layer", {
      action: "reorder",
      layerId: bl.layer.id,
      toIndex: 0,
    });
    await handleToolDispatch("scdraw_bitmap_manage_layer", {
      action: "reorder",
      layerId: bl.layer.id,
      toIndex: 1,
    });
    await handleToolDispatch("scdraw_bitmap_manage_layer", {
      action: "merge_down",
      layerId: bl.layer.id,
    });
    const bl2 = await handleToolDispatch("scdraw_bitmap_manage_layer", {
      action: "add",
      name: "Top2",
    });
    await handleToolDispatch("scdraw_bitmap_manage_layer", {
      action: "remove",
      layerId: bl2.layer.id,
    });
    await handleToolDispatch("scdraw_bitmap_manage_layer", {
      action: "flatten",
    });
    await assert.rejects(
      () => handleToolDispatch("scdraw_bitmap_manage_layer", { action: "bad" }),
      /Unknown bitmap layer action/,
    );

    // Bitmap selection actions + error
    await handleToolDispatch("scdraw_bitmap_selection", {
      action: "set",
      rect: { x: 0, y: 0, width: 16, height: 16 },
    });
    await handleToolDispatch("scdraw_bitmap_selection", { action: "all" });
    await handleToolDispatch("scdraw_bitmap_selection", { action: "invert" });
    await handleToolDispatch("scdraw_bitmap_selection", { action: "invert" });
    await handleToolDispatch("scdraw_bitmap_selection", {
      action: "fill_pixels",
      color: "#00ff00",
    });
    await handleToolDispatch("scdraw_bitmap_selection", { action: "copy" });
    await handleToolDispatch("scdraw_bitmap_selection", {
      action: "copy_merged",
    });
    await handleToolDispatch("scdraw_bitmap_selection", { action: "cut" });
    await handleToolDispatch("scdraw_bitmap_selection", {
      action: "paste",
      pasteMode: "new_layer",
    });
    await handleToolDispatch("scdraw_bitmap_selection", { action: "all" });
    await handleToolDispatch("scdraw_bitmap_selection", {
      action: "delete_pixels",
    });
    await handleToolDispatch("scdraw_bitmap_selection", { action: "clear" });
    await assert.rejects(
      () => handleToolDispatch("scdraw_bitmap_selection", { action: "bad" }),
      /Unknown bitmap selection action/,
    );

    // Export PNG & bridge
    assert.ok(
      (await handleToolDispatch("scdraw_export_png", {})).dataUrl.startsWith(
        "data:image/png",
      ),
    );
    await handleToolDispatch("scdraw_embed_bitmap_in_vector", {
      layerName: "Embedded",
    });
    await handleToolDispatch("scdraw_rasterize_vector_to_bitmap", {
      layerName: "Rasterized",
    });

    // Animation tools + errors
    await handleToolDispatch("scdraw_new_animation", {
      mode: "vector",
      width: 100,
      height: 80,
    });
    assert.ok((await handleToolDispatch("scdraw_get_animation_status")).frames);
    await handleToolDispatch("scdraw_animation_manage_frame", {
      action: "add",
      name: "F2",
      delayMs: 100,
    });
    await handleToolDispatch("scdraw_animation_manage_frame", {
      action: "duplicate",
      frameIndex: 0,
    });
    await handleToolDispatch("scdraw_animation_manage_frame", {
      action: "select",
      frameIndex: 1,
    });
    await handleToolDispatch("scdraw_animation_manage_frame", {
      action: "update",
      frameIndex: 1,
      name: "Edited",
      delayMs: 90,
    });
    await handleToolDispatch("scdraw_animation_manage_frame", {
      action: "reorder",
      fromIndex: 0,
      toIndex: 1,
    });
    await handleToolDispatch("scdraw_animation_manage_frame", {
      action: "reverse",
    });
    await handleToolDispatch("scdraw_animation_manage_frame", {
      action: "pingpong",
    });
    await handleToolDispatch("scdraw_animation_manage_frame", {
      action: "delete",
      frameIndex: 1,
    });
    await assert.rejects(
      () =>
        handleToolDispatch("scdraw_animation_manage_frame", { action: "bad" }),
      /Unknown animation frame action/,
    );

    await handleToolDispatch("scdraw_animation_tween", {
      fromIndex: 0,
      toIndex: 1,
      steps: 2,
    });
    await handleToolDispatch("scdraw_animation_trim", {
      trimStart: 0,
      trimEnd: 1,
      apply: false,
    });
    await handleToolDispatch("scdraw_animation_trim", {
      trimStart: 0,
      trimEnd: 1,
      apply: true,
    });
    await handleToolDispatch("scdraw_animation_playback", { action: "play" });
    await handleToolDispatch("scdraw_animation_playback", { action: "pause" });
    await handleToolDispatch("scdraw_animation_playback", { action: "stop" });
    await handleToolDispatch("scdraw_animation_playback", {
      action: "seek",
      frameIndex: 0,
    });
    await handleToolDispatch("scdraw_animation_playback", {
      action: "set_timing",
      fps: 15,
      loopMode: "loop",
      speedMultiplier: 1,
    });
    await assert.rejects(
      () => handleToolDispatch("scdraw_animation_playback", { action: "bad" }),
      /Unknown playback action/,
    );

    await handleToolDispatch("scdraw_animation_capture_studio", {
      studio: "vector",
    });
    assert.ok(
      (
        await handleToolDispatch("scdraw_export_animated_svg", {
          engine: "smil",
        })
      ).svg.includes("<svg"),
    );
    assert.equal(
      (await handleToolDispatch("scdraw_export_animation", { format: "svg" }))
        .extension,
      "svg",
    );
    await handleToolDispatch("scdraw_animation_rasterize_to_bitmap", {});

    // Unknown tool
    await assert.rejects(
      () => handleToolDispatch("scdraw_unknown_tool"),
      /Unknown scdraw tool/,
    );

    // registerNativeWebMcp & restoreVectorStudioIfDefaultPages
    const registered = [];
    dom.document.modelContext = {
      registerTool: (def) => registered.push(def.name),
    };
    registerNativeWebMcp();
    assert.equal(registered.length, 36);
    restoreVectorStudioIfDefaultPages();
  } finally {
    dom.cleanup();
  }
});

test("Adapter: handleToolDispatch fallback defaults across vector, bitmap, OPFS, and animation tools", async () => {
  const dom = installMockDom();
  const savedNav = globalThis.navigator;
  try {
    const { root } = createMockOpfsRoot();
    Object.defineProperty(globalThis, "navigator", {
      value: { storage: { getDirectory: async () => root } },
      configurable: true,
    });
    await handleToolDispatch("scdraw_new_vector", {});
    const e1 = await handleToolDispatch("scdraw_add_shape", {
      type: "rect",
      x: 5,
      y: 5,
      width: 20,
      height: 20,
    });
    const e2 = await handleToolDispatch("scdraw_add_shape", {
      type: "rect",
      x: 40,
      y: 40,
      width: 20,
      height: 20,
    });
    scdraw.selectedIds.set([e1.element.id, e2.element.id]);
    const l = await handleToolDispatch("scdraw_manage_layer", {
      action: "add",
    });
    await handleToolDispatch("scdraw_manage_layer", {
      action: "update",
      layerId: l.layer.id,
    });
    await handleToolDispatch("scdraw_manage_layer", {
      action: "reorder",
      layerId: l.layer.id,
    });
    await handleToolDispatch("scdraw_transform_elements", { action: "align" });
    await handleToolDispatch("scdraw_transform_elements", {
      action: "distribute",
    });
    const g = await handleToolDispatch("scdraw_transform_elements", {
      action: "group",
    });
    await handleToolDispatch("scdraw_transform_elements", {
      action: "z_order",
      ids: [g.group.id],
    });
    await handleToolDispatch("scdraw_transform_elements", {
      action: "ungroup",
      ids: [g.group.id],
    });

    await handleToolDispatch("scdraw_new_bitmap", {});
    await handleToolDispatch("scdraw_bitmap_draw_stroke", {});
    await handleToolDispatch("scdraw_bitmap_fill", { x: 1, y: 1 });
    const bl = await handleToolDispatch("scdraw_bitmap_manage_layer", {
      action: "add",
    });
    await handleToolDispatch("scdraw_bitmap_manage_layer", {
      action: "update",
      layerId: bl.layer.id,
    });
    await handleToolDispatch("scdraw_bitmap_manage_layer", {
      action: "reorder",
      layerId: bl.layer.id,
    });
    await handleToolDispatch("scdraw_bitmap_manage_layer", { action: "add" });
    await handleToolDispatch("scdraw_bitmap_manage_layer", {
      action: "merge_down",
    });
    await handleToolDispatch("scdraw_bitmap_selection", { action: "set" });
    await handleToolDispatch("scdraw_bitmap_selection", { action: "all" });
    await handleToolDispatch("scdraw_bitmap_selection", {
      action: "fill_pixels",
    });
    await handleToolDispatch("scdraw_bitmap_selection", { action: "cut" });
    await handleToolDispatch("scdraw_bitmap_selection", { action: "paste" });
    await handleToolDispatch("scdraw_export_png", {
      saveToWorkspace: true,
      filename: "out.png",
    });

    await handleToolDispatch("scdraw_new_animation", {});
    await handleToolDispatch("scdraw_animation_manage_frame", {
      action: "add",
    });
    await handleToolDispatch("scdraw_animation_manage_frame", {
      action: "duplicate",
    });
    await handleToolDispatch("scdraw_animation_manage_frame", {
      action: "select",
    });
    await handleToolDispatch("scdraw_animation_manage_frame", {
      action: "update",
    });
    await handleToolDispatch("scdraw_animation_manage_frame", {
      action: "reorder",
    });
    await handleToolDispatch("scdraw_animation_manage_frame", {
      action: "delete",
    });
    await handleToolDispatch("scdraw_animation_tween", {});
    await handleToolDispatch("scdraw_animation_playback", { action: "seek" });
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

test("Adapter: restoreVectorStudioIfDefaultPages handles /pages/ and /main/bitmap/ routes", () => {
  const dom = installMockDom();
  try {
    dom.window.location.pathname = "/pages/";
    restoreVectorStudioIfDefaultPages();
    dom.window.location.pathname = "/main/bitmap/";
    restoreVectorStudioIfDefaultPages();
  } finally {
    dom.cleanup();
  }
});
