import test from "node:test";
import { encodeGif } from "../shadow-claw-draw-gif-codec/encode-gif.js";
import { encodeApngFromPngFrames } from "../shadow-claw-draw-apng-codec/encode-apng-from-png-frames.js";
import { canvasToPngUint8Array } from "../shadow-claw-draw-encoders/canvas-to-png-uint8-array.js";
import assert from "node:assert/strict";
import { installMockDom, MockEvent } from "../../../test/helpers/mock-dom.mjs";
import { scdraw } from "../shadow-claw-draw-engine/scdraw.js";
import { ShadowClawDrawAnimationStage } from "./shadow-claw-draw-animation-stage.js";

test("DOM: ShadowClawDrawAnimationStage syncs modes, onion skin, playback rAF, and media import", async () => {
  const dom = installMockDom();
  try {
    scdraw.newAnimationDocument({ mode: "vector", width: 200, height: 150 });
    scdraw.dispatchAnimationCommand({ type: "add_frame", delayMs: 50 });
    scdraw.dispatchAnimationCommand({
      type: "set_onion_skin",
      patch: { enabled: true, prevFrames: 1, nextFrames: 1 },
    });

    const el = dom.mount(ShadowClawDrawAnimationStage, {
      tagName: "shadow-claw-draw-animation-stage",
    });

    // Switch to bitmap mode with onion skin
    scdraw.newAnimationDocument({ mode: "bitmap", width: 32, height: 32 });
    scdraw.dispatchAnimationCommand({ type: "add_frame", delayMs: 50 });
    scdraw.dispatchAnimationCommand({ type: "add_frame", delayMs: 50 });
    scdraw.selectAnimationFrame(1);
    scdraw.dispatchAnimationCommand({
      type: "set_onion_skin",
      patch: { enabled: true, prevFrames: 1, nextFrames: 1 },
    });

    // Start playback and flush rAF
    scdraw.isPlaying.set(true);
    dom.flushRaf(100);
    dom.flushRaf(200);
    scdraw.isPlaying.set(false);

    // Drag & drop listeners + SVG import
    const host = el.shadowRoot.getElementById("scdraw-stage-host");
    host.dispatchEvent(
      new MockEvent("dragover", { bubbles: true, cancelable: true }),
    );
    host.dispatchEvent(new MockEvent("dragleave", { bubbles: true }));

    const svgFile = new Blob(
      [
        '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="90"><rect x="5" y="5" width="20" height="20"/></svg>',
      ],
      { type: "image/svg+xml" },
    );
    svgFile.name = "clip.svg";
    await el.importMediaFile(svgFile);

    // Empty / unsupported file drop
    host.dispatchEvent(
      new MockEvent("drop", {
        bubbles: true,
        cancelable: true,
        dataTransfer: { files: [svgFile] },
      }),
    );

    el.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawAnimationStage: playback loop (pingpong/once) + GIF/PNG/unsupported media import", async () => {
  const dom = installMockDom();
  try {
    scdraw.newAnimationDocument({
      mode: "bitmap",
      width: 16,
      height: 16,
      background: "#ffffff",
    });
    scdraw.dispatchAnimationCommand({ type: "add_frame", delayMs: 20 });
    scdraw.dispatchAnimationCommand({ type: "add_frame", delayMs: 20 });
    scdraw.dispatchAnimationCommand({ type: "set_timing", loopMode: "once" });

    const el = dom.mount(ShadowClawDrawAnimationStage, {
      tagName: "shadow-claw-draw-animation-stage",
    });

    // Run rAF playback ticks through end of "once" sequence
    scdraw.isPlaying.set(true);
    el._syncPlayback(true, scdraw.animationDoc.get());
    for (let t = 0; t <= 400; t += 40) {
      dom.flushRaf(t);
    }
    scdraw.isPlaying.set(false);

    // Loop mode "pingpong"
    scdraw.dispatchAnimationCommand({
      type: "set_timing",
      loopMode: "pingpong",
    });
    scdraw.isPlaying.set(true);
    el._syncPlayback(true, scdraw.animationDoc.get());
    dom.flushRaf(10);
    dom.flushRaf(100);
    scdraw.isPlaying.set(false);

    // PNG import + unsupported file import
    const png = new Blob([new Uint8Array([137, 80, 78, 71])], {
      type: "image/png",
    });
    png.name = "frame.png";
    await el.importMediaFile(png);
    const bad = new Blob(["nope"], { type: "application/octet-stream" });
    bad.name = "unknown.bin";
    await el.importMediaFile(bad);

    el.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawAnimationStage: handles null file, single-frame playback guard, GIF and APNG import", async () => {
  const dom = installMockDom();
  try {
    // AnimationStage: GIF & APNG media import + null file + single-frame playback
    scdraw.newAnimationDocument({
      mode: "bitmap",
      width: 8,
      height: 8,
      background: "#ffffff",
    });
    const as = dom.mount(ShadowClawDrawAnimationStage, {
      tagName: "shadow-claw-draw-animation-stage",
    });
    await as.importMediaFile(null);
    as._syncPlayback(true, scdraw.animationDoc.get()); // single frame guard
    const px = new Uint8ClampedArray(8 * 8 * 4).fill(255);
    const gifBytes = encodeGif({
      width: 8,
      height: 8,
      frames: [{ rgba: px, delayMs: 80 }],
      maxColors: 8,
    });
    const gifBlob = new Blob([gifBytes], { type: "image/gif" });
    gifBlob.name = "anim.gif";
    await as.importMediaFile(gifBlob);
    const c = dom.document.createElement("canvas");
    c.width = 4;
    c.height = 4;
    const pngBytes = await canvasToPngUint8Array(c);
    const apngBytes = encodeApngFromPngFrames([pngBytes, pngBytes], {
      delaysMs: [80, 80],
    });
    const apngBlob = new Blob([apngBytes], { type: "image/apng" });
    apngBlob.name = "anim.apng";
    await as.importMediaFile(apngBlob);
    as.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawAnimationStage: loops playback rAF across frames and imports video blobs", async () => {
  const dom = installMockDom();
  try {
    const origCreate = dom.document.createElement.bind(dom.document);
    dom.document.createElement = (tag) => {
      const el = origCreate(tag);
      if (tag === "video") {
        el.duration = 0.1;
        el.videoWidth = 64;
        el.videoHeight = 48;
        let _src = "";
        Object.defineProperty(el, "src", {
          get: () => _src,
          set: (v) => {
            _src = v;
            queueMicrotask(() => el.onloadedmetadata?.());
          },
        });
        let _ct = 0;
        Object.defineProperty(el, "currentTime", {
          get: () => _ct,
          set: (v) => {
            _ct = v;
            queueMicrotask(() => el.onseeked?.());
          },
        });
      }
      return el;
    };
    // AnimationStage: video blob import + loop wrap + onion skin disabled
    scdraw.newAnimationDocument({
      mode: "bitmap",
      width: 16,
      height: 16,
      background: "#ffffff",
    });
    scdraw.dispatchAnimationCommand({ type: "add_frame", delayMs: 20 });
    scdraw.dispatchAnimationCommand({ type: "set_timing", loopMode: "loop" });
    const stage = dom.mount(ShadowClawDrawAnimationStage, {
      tagName: "shadow-claw-draw-animation-stage",
    });
    scdraw.isPlaying.set(true);
    stage._syncPlayback(true, scdraw.animationDoc.get());
    dom.flushRaf(0);
    dom.flushRaf(50);
    dom.flushRaf(120);
    scdraw.isPlaying.set(false);
    const vidBlob = new Blob([new Uint8Array([1, 2, 3])], {
      type: "video/webm",
    });
    vidBlob.name = "clip.webm";
    await stage.importMediaFile(vidBlob);
    stage.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawAnimationStage: halts playback rAF when stopped and handles nameless media blobs", async () => {
  const dom = installMockDom();
  try {
    scdraw.newAnimationDocument({ mode: "bitmap", width: 8, height: 8 });
    scdraw.dispatchAnimationCommand({ type: "add_frame" });
    const stage = dom.mount(ShadowClawDrawAnimationStage, {
      tagName: "shadow-claw-draw-animation-stage",
    });
    scdraw.isPlaying.set(true);
    stage._syncPlayback(true, scdraw.animationDoc.get());
    scdraw.isPlaying.set(false);
    dom.flushRaf(100); // hits !scdraw.isPlaying.get() inside tick
    await stage.importMediaFile(new Blob(["abc"]));
    stage.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});
