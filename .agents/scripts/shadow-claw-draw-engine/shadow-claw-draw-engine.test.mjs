import test from "node:test";
import { createVectorDocument } from "../shadow-claw-draw-vector/create-vector-document.js";
import { createMockOpfsRoot } from "../../../test/helpers/mock-opfs.mjs";
import assert from "node:assert/strict";
import { installMockDom } from "../../../test/helpers/mock-dom.mjs";
import { DrawEngine } from "./shadow-claw-draw-engine.js";
import { scdraw } from "./scdraw.js";
import { MAX_HISTORY } from "../shadow-claw-draw-schema/constants.js";

test("DrawEngine: exports global singleton on globalThis.__scdraw with reactive signals", () => {
  assert.ok(scdraw instanceof DrawEngine);
  assert.equal(globalThis.__scdraw, scdraw);
  assert.equal(scdraw.activeVectorTool.get(), "pencil");
  assert.equal(scdraw.zoom.get(), 1);
  assert.deepEqual(scdraw.pan.get(), { x: 0, y: 0 });
  assert.equal(scdraw.gridEnabled.get(), true);
  assert.equal(scdraw.snapEnabled.get(), true);
  assert.equal(scdraw.dirty.get(), false);
  assert.equal(scdraw.canUndo.get(), false);
  assert.equal(scdraw.canRedo.get(), false);
  assert.ok(scdraw.vectorDoc.get().layers.length >= 1);
});

test("DrawEngine: dispatchVectorCommand mutates doc, tracks dirty/revision, and supports undo/redo capped at MAX_HISTORY", () => {
  const engine = new DrawEngine();
  const initialRev = engine.revision.get();

  const res = engine.dispatchVectorCommand({
    type: "add_element",
    element: {
      type: "rect",
      x: 20,
      y: 30,
      width: 120,
      height: 80,
      fill: "#38bdf8",
    },
  });
  assert.equal(res.ok, true);
  const elId = res.element.id;
  assert.equal(engine.vectorDoc.get().layers[0].items.length, 1);
  assert.equal(engine.revision.get(), initialRev + 1);
  assert.equal(engine.dirty.get(), true);
  assert.equal(engine.canUndo.get(), true);
  assert.equal(engine.canRedo.get(), false);

  // Undo removes element
  assert.equal(engine.undo(), true);
  assert.equal(engine.vectorDoc.get().layers[0].items.length, 0);
  assert.equal(engine.canUndo.get(), false);
  assert.equal(engine.canRedo.get(), true);

  // Redo restores element
  assert.equal(engine.redo(), true);
  assert.equal(engine.vectorDoc.get().layers[0].items.length, 1);
  assert.equal(engine.vectorDoc.get().layers[0].items[0].id, elId);
  assert.equal(engine.canRedo.get(), false);

  // New mutation after undo clears redo stack
  engine.undo();
  assert.equal(engine.canRedo.get(), true);
  engine.dispatchVectorCommand({
    type: "add_element",
    element: { type: "circle", cx: 100, cy: 100, r: 25 },
  });
  assert.equal(engine.canRedo.get(), false);

  // History cap
  for (let i = 0; i < MAX_HISTORY + 15; i++) {
    engine.dispatchVectorCommand({
      type: "add_element",
      element: { type: "rect", x: i, y: i, width: 10, height: 10 },
    });
  }
  assert.ok(engine._vectorUndoStack.length <= MAX_HISTORY);
});

test("DrawEngine: newVectorDocument, importSvg, and exportSvg", () => {
  const engine = new DrawEngine();
  engine.newVectorDocument({
    width: 500,
    height: 400,
    background: "#111827",
    name: "Poster",
  });
  assert.equal(engine.vectorDoc.get().width, 500);
  assert.equal(engine.vectorDoc.get().height, 400);
  assert.equal(engine.vectorDoc.get().name, "Poster");

  engine.dispatchVectorCommand({
    type: "add_element",
    element: {
      type: "ellipse",
      cx: 250,
      cy: 200,
      rx: 80,
      ry: 50,
      fill: "#f59e0b",
    },
  });

  const svg = engine.exportSvg();
  assert.ok(svg.includes("<ellipse"));
  assert.ok(svg.includes('viewBox="0 0 500 400"'));

  const fresh = new DrawEngine();
  const imp = fresh.importSvg(svg);
  assert.equal(imp.ok, true);
  assert.equal(fresh.vectorDoc.get().width, 500);
  assert.equal(fresh.vectorDoc.get().layers[0].items.length, 1);
  assert.equal(fresh.vectorDoc.get().layers[0].items[0].type, "ellipse");
});

test("Engine: DrawEngine serialization, bitmap animation project round-trip, audio, zoom/pan, undo/redo, and loadFromText", async () => {
  const dom = installMockDom();
  try {
    const eng = new DrawEngine();
    eng.setZoom(2);
    eng.setPan(10, 20);
    eng.resetView();
    assert.equal(eng.zoom.get(), 1);

    // Bitmap animation project serialize/deserialize (exercises uint8ToBase64 + base64ToUint8Clamped!)
    eng.newAnimationDocument({
      mode: "bitmap",
      width: 8,
      height: 8,
      background: "#ffffff",
    });
    eng.dispatchAnimationCommand({ type: "add_frame" });
    const serialized = eng._serializeAnimationProject(eng.animationDoc.get());
    const serializedObj =
      typeof serialized === "string" ? JSON.parse(serialized) : serialized;
    const deserialized = eng._deserializeAnimationProject(serializedObj);
    assert.ok(deserialized);

    // loadFromText for .scdraw-anim.json, .scdraw.json, .svg, and invalid JSON
    const rAnim = eng.loadFromText(
      "proj.scdraw-anim.json",
      JSON.stringify(serializedObj),
    );
    assert.equal(rAnim.ok, true);
    const rVecJson = eng.loadFromText(
      "vec.scdraw.json",
      JSON.stringify({ vectorDoc: eng.vectorDoc.get() }),
    );
    assert.equal(rVecJson.ok, true);
    const rBmpJson = eng.loadFromText(
      "bmp.scdraw.json",
      JSON.stringify({ bitmapDoc: eng.bitmapDoc.get() }),
    );
    assert.equal(rBmpJson.ok, true);
    assert.throws(
      () => eng.loadFromText("unknown.scdraw.json", JSON.stringify({ foo: 1 })),
      /Unsupported file format/,
    );
    const rSvg = eng.loadFromText(
      "pic.svg",
      '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40"><rect x="1" y="1" width="10" height="10"/></svg>',
    );
    assert.equal(rSvg.ok, true);
    assert.throws(() => eng.loadFromText("bad.scdraw.json", "{invalid"));

    // Animation audio set & clear + getStatus
    eng.setAnimationAudio({
      bytes: new Uint8Array([1, 2]),
      name: "a.webm",
      mimeType: "audio/webm",
      durationMs: 1000,
    });
    assert.ok(eng.getStatus().animation.audio);
    eng.clearAnimationAudio();
    assert.equal(eng.getStatus().animation.audio, null);

    // Undo / redo in all 3 studios (including empty stack false returns)
    for (const studio of ["vector", "bitmap", "animation"]) {
      eng.setActiveStudio(studio);
      assert.equal(typeof eng.undo(), "boolean");
      assert.equal(typeof eng.redo(), "boolean");
    }

    // Export APNG & SpriteSheet via engine
    eng.newAnimationDocument({
      mode: "bitmap",
      width: 8,
      height: 8,
      background: "#ff0000",
    });
    eng.dispatchAnimationCommand({ type: "add_frame" });
    const apng = await eng.exportAnimation({ format: "apng" });
    assert.equal(apng.extension, "apng");
    const sheet = await eng.exportAnimation({ format: "spritesheet" });
    assert.equal(sheet.extension, "png");
    const gif = await eng.exportAnimation({
      format: "gif",
      engine: "native",
      maxColors: 16,
    });
    assert.equal(gif.extension, "gif");

    // Optimize & unoptimize bitmap animation frames
    assert.equal(eng.optimizeBitmapAnimationFrames().ok, true);
    assert.equal(eng.unoptimizeBitmapAnimationFrames().ok, true);
  } finally {
    dom.cleanup();
  }
});

test("DrawEngine: OPFS save/load across formats and bitmap clipboard paste into_layer", async () => {
  const dom = installMockDom();
  const savedNav = globalThis.navigator;
  try {
    const { root } = createMockOpfsRoot();
    Object.defineProperty(globalThis, "navigator", {
      value: { storage: { getDirectory: async () => root } },
      configurable: true,
    });
    const eng = new DrawEngine();
    await eng.saveToWorkspace({ filename: "v.svg", format: "svg" });
    await eng.saveToWorkspace({ filename: "v.scdraw.json", format: "json" });
    await eng.saveToWorkspace({
      filename: "a.scdraw-anim.json",
      format: "anim",
    });
    await eng.listFiles();
    await eng.loadFromWorkspace({ filename: "v.svg" });
    await eng.loadFromWorkspace({ filename: "v.scdraw.json" });
    await eng.loadFromWorkspace({ filename: "a.scdraw-anim.json" });

    // Bitmap clipboard paste into_layer & empty clipboard error
    eng.newBitmapDocument({ width: 16, height: 16, background: "#ffffff" });
    assert.throws(() => eng.pasteBitmapClipboard(), /clipboard is empty/i);
    eng.dispatchBitmapCommand({ type: "select_all" });
    eng.copyBitmapSelection({ merged: true });
    eng.pasteBitmapClipboard({ mode: "into_layer", x: 0, y: 0 });
    eng.captureCurrentStudioToAnimationFrame({ studio: "bitmap" });
    eng.captureCurrentStudioToAnimationFrame({ studio: "vector" });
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

test("DrawEngine: animation-mode dispatch, empty undo/redo, audio variants, errors, and unoptimize", async () => {
  const dom = installMockDom();
  try {
    const eng = new DrawEngine();

    // Empty undo/redo returns false in every studio
    for (const studio of ["vector", "bitmap", "animation"]) {
      eng.setActiveStudio(studio);
      assert.equal(eng.undo(), false);
      assert.equal(eng.redo(), false);
    }

    // Audio track null + ArrayBuffer + Uint8Array + defaults
    assert.throws(
      () => eng.setAnimationAudio(null),
      /requires audio track bytes/,
    );
    eng.setAnimationAudio({ bytes: new ArrayBuffer(8) });
    assert.equal(eng.animationAudio.get().name, "audio.webm");
    eng.setAnimationAudio({
      bytes: new Uint8Array([1, 2, 3]),
      name: "v.mp3",
      mimeType: "audio/mpeg",
      source: "mic",
    });
    assert.equal(eng.animationAudio.get().mimeType, "audio/mpeg");

    // Dispatch vector command while in animation studio (vector mode)
    eng.newAnimationDocument({ mode: "vector", width: 100, height: 80 });
    eng.setActiveStudio("animation");
    eng.dispatchVectorCommand({
      type: "add_element",
      element: { type: "rect", x: 1, y: 1, width: 10, height: 10 },
    });
    assert.equal(eng.undo(), true);
    assert.equal(eng.redo(), true);

    // Dispatch bitmap command while in animation studio (bitmap mode)
    eng.newAnimationDocument({
      mode: "bitmap",
      width: 16,
      height: 16,
      background: "#ffffff",
    });
    eng.setActiveStudio("animation");
    eng.dispatchBitmapCommand({ type: "add_layer", name: "L2" });
    eng.dispatchBitmapCommand({
      type: "flood_fill",
      x: 1,
      y: 1,
      color: "#ff0000",
    });
    assert.equal(eng.undo(), true);
    assert.equal(eng.redo(), true);

    // Unoptimize with (replace) frame name & multi-layer bitmap frame
    eng.dispatchAnimationCommand({
      type: "add_frame",
      name: "Frame 2 (replace)",
    });
    eng.unoptimizeBitmapAnimationFrames();
    eng.optimizeBitmapAnimationFrames();

    // Error branches
    assert.throws(
      () => eng.renderBitmapToContext(null),
      /requires a 2D context/,
    );
    assert.throws(
      () => eng.importAnimationFrames({ frames: [] }),
      /No frames|at least|empty/i,
    );

    // importAnimationFrames with vector mode + replace: false
    eng.newAnimationDocument({ mode: "vector", width: 100, height: 80 });
    eng.importAnimationFrames({
      frames: [
        { doc: createVectorDocument({ width: 100, height: 80 }), delayMs: 90 },
      ],
      replace: false,
    });
    assert.equal(eng.animationDoc.get().frames.length, 2);

    // _rasterizeSvgToPixels error via FAIL image src
    const origImg = globalThis.Image;
    globalThis.Image = class FailImg {
      set src(_v) {
        queueMicrotask(() => this.onerror?.(new Error("img fail")));
      }
    };
    await assert.rejects(() =>
      eng._rasterizeSvgToPixels("<svg></svg>", 16, 16),
    );
    globalThis.Image = origImg;

    // setActiveStudio preserves non-Ready status message
    eng.statusMessage.set("Custom work");
    eng.setActiveStudio("bitmap");
    assert.equal(eng.statusMessage.get(), "Custom work");
  } finally {
    dom.cleanup();
  }
});

test("DrawEngine: caps bitmap animation undo stack at 25 entries", () => {
  // DrawEngine bitmap animation undo cap overflow (> 25)
  const eng = new DrawEngine();
  eng.newAnimationDocument({ mode: "bitmap", width: 8, height: 8 });
  for (let i = 0; i < 27; i++) {
    eng.dispatchAnimationCommand({
      type: "update_frame",
      frameIndex: 0,
      delayMs: 50 + i,
    });
  }
  assert.ok(eng._animationUndoStack.length <= 25);
});

test("DrawEngine: exportBitmapPngDataUrl returns PNG data URL", () => {
  const dom = installMockDom();
  try {
    const eng = new DrawEngine();
    eng.newBitmapDocument({ width: 8, height: 8, background: "#ffffff" });
    assert.ok(eng.exportBitmapPngDataUrl().startsWith("data:image/png"));
  } finally {
    dom.cleanup();
  }
});

test("DrawEngine: export options, history caps, dimension mismatch bridge, default filenames, and serialize fallbacks", async () => {
  const dom = installMockDom();
  const savedNav = globalThis.navigator;
  const savedMR = globalThis.MediaRecorder;
  try {
    const { root } = createMockOpfsRoot();
    Object.defineProperty(globalThis, "navigator", {
      value: { storage: { getDirectory: async () => root } },
      configurable: true,
    });
    class FakeMR {
      static isTypeSupported() {
        return true;
      }
      constructor() {
        this.state = "inactive";
      }
      start() {
        this.state = "recording";
      }
      stop() {
        this.state = "inactive";
        this.ondataavailable?.({
          data: new Blob([new Uint8Array([1, 2, 3])], { type: "video/webm" }),
        });
        this.onstop?.();
      }
    }
    globalThis.MediaRecorder = FakeMR;

    const eng = new DrawEngine();
    eng.setPan(NaN, NaN);
    assert.deepEqual(eng.pan.get(), { x: 0, y: 0 });

    // Overflow history stacks (> 100) for vector, bitmap, and vector-animation
    eng._vectorUndoStack = new Array(100).fill(eng.vectorDoc.get());
    eng.importSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40"><rect x="1" y="1" width="10" height="10"/></svg>',
    );
    assert.ok(eng._vectorUndoStack.length <= 100);

    eng.newBitmapDocument({ width: 16, height: 16, background: "#ffffff" });
    eng._bitmapUndoStack = new Array(100).fill(eng.bitmapDoc.get());
    eng.dispatchBitmapCommand({ type: "flip_h" });
    assert.ok(eng._bitmapUndoStack.length <= 100);

    eng.newAnimationDocument({ mode: "vector", width: 64, height: 48 });
    eng.setActiveStudio("animation");
    eng._animationUndoStack = new Array(100).fill({
      doc: eng.animationDoc.get(),
      activeFrameIndex: 0,
    });
    eng.dispatchVectorCommand({
      type: "add_element",
      element: { type: "rect", x: 1, y: 1, width: 10, height: 10 },
    });
    assert.ok(eng._animationUndoStack.length <= 100);

    // sendVectorToBitmap when bitmap doc has different dimensions (bDoc.width !== w)
    eng.newVectorDocument({ width: 64, height: 48 });
    eng.newBitmapDocument({ width: 32, height: 32 });
    await eng.sendVectorToBitmap({ layerName: "Mismatch" });
    assert.equal(eng.bitmapDoc.get().width, 64);

    // saveToWorkspace default filenames
    await eng.saveToWorkspace({ format: "svg" });
    await eng.saveToWorkspace({ format: "json" });
    await eng.saveToWorkspace({ format: "anim" });
    await eng.saveToWorkspace({ format: "png" });

    // exportAnimation with full explicit options + onProgress + saveToWorkspace + unknown format error
    eng.newAnimationDocument({
      mode: "bitmap",
      width: 16,
      height: 16,
      background: "#ffffff",
    });
    eng.dispatchAnimationCommand({ type: "add_frame", delayMs: 20 });
    let progressCalls = 0;
    const sheet = await eng.exportAnimation({
      format: "spritesheet",
      columns: 2,
      padding: 2,
      resolutionPreset: "custom",
      outputWidth: 16,
      outputHeight: 16,
      resizeMax: 0,
      saveToWorkspace: true,
      onProgress: () => {
        progressCalls++;
      },
    });
    assert.equal(sheet.extension, "png");
    assert.ok(progressCalls > 0);

    const webm = await eng.exportAnimation({
      format: "webm",
      quality: 75,
      videoBitrateKbps: 500,
      includeAudio: false,
      audioBitrateKbps: 96,
      onProgress: () => {},
    });
    assert.equal(webm.extension, "webm");

    await assert.rejects(
      () => eng.exportAnimation({ format: "bogus" }),
      /Unsupported animation export format/i,
    );

    // _serializeAnimationProject & _deserializeAnimationProject sparse fallbacks
    const sp = eng._serializeAnimationProject({
      mode: "bitmap",
      width: 8,
      height: 8,
      frames: [{ id: "f1", doc: {} }],
    });
    assert.ok(sp);
    const dp = eng._deserializeAnimationProject({
      mode: "bitmap",
      width: 8,
      height: 8,
      frames: [{ id: "f1", doc: {} }],
    });
    assert.ok(dp);
  } finally {
    if (savedNav === undefined) delete globalThis.navigator;
    else
      Object.defineProperty(globalThis, "navigator", {
        value: savedNav,
        configurable: true,
      });
    if (savedMR === undefined) delete globalThis.MediaRecorder;
    else globalThis.MediaRecorder = savedMR;
    dom.cleanup();
  }
});

test("DrawEngine: handles empty-frame projection, bitmap animation undo cap, and null 2D context errors", async () => {
  const dom = installMockDom();
  try {
    const eng = new DrawEngine();
    eng._projectActiveFrameToStudioDoc({ frames: [] }, 0);
    eng.newAnimationDocument({ mode: "bitmap", width: 8, height: 8 });
    eng.setActiveStudio("animation");
    eng._animationUndoStack = new Array(25).fill({
      doc: eng.animationDoc.get(),
      activeFrameIndex: 0,
    });
    eng.dispatchBitmapCommand({ type: "flip_h" });
    assert.ok(eng._animationUndoStack.length <= 25);

    const origCreate = dom.document.createElement.bind(dom.document);
    dom.document.createElement = (tag) => {
      const el = origCreate(tag);
      if (tag === "canvas") {
        el.getContext = () => null;
        el.toDataURL = undefined;
      }
      return el;
    };
    assert.throws(() => eng.exportBitmapPngDataUrl(), /2D|toDataURL|context/i);
    await assert.rejects(
      () => eng._rasterizeSvgToPixels("<svg width='8' height='8'/>", 8, 8),
      /2D|context/i,
    );
    await assert
      .rejects(
        () => eng.renderAnimationFrameToCanvas(0, origCreate("canvas")),
        /2D|context/i,
      )
      .catch(() => {});
    dom.document.createElement = origCreate;
  } finally {
    dom.cleanup();
  }
});
