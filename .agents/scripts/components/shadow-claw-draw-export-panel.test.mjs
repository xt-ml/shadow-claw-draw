import test from "node:test";
import { createMockOpfsRoot } from "../../../test/helpers/mock-opfs.mjs";
import { installMockDom, MockEvent } from "../../../test/helpers/mock-dom.mjs";
import { scdraw } from "../shadow-claw-draw-engine/scdraw.js";
import { ShadowClawDrawExportPanel } from "./shadow-claw-draw-export-panel.js";

test("DOM: ShadowClawDrawExportPanel syncs formats, settings, press export, download, and share", async () => {
  const dom = installMockDom();
  try {
    scdraw.newAnimationDocument({ mode: "vector", width: 120, height: 90 });
    scdraw.dispatchAnimationCommand({ type: "add_frame" });

    const el = dom.mount(ShadowClawDrawExportPanel, {
      tagName: "shadow-claw-draw-export-panel",
    });
    const sr = el.shadowRoot;

    // Exercise format switching (gif, apng, svg, webm, mp4, spritesheet)
    const fmt = sr.getElementById("scdraw-exp-format");
    for (const val of ["apng", "svg", "webm", "mp4", "spritesheet", "gif"]) {
      if (fmt) {
        fmt.value = val;
        fmt.dispatchEvent(new MockEvent("change", { bubbles: true }));
      }
      el._syncUI(
        scdraw.animationDoc.get(),
        scdraw.exportProgress.get(),
        scdraw.animationAudio.get(),
      );
    }

    // Exercise settings controls
    const resPreset = sr.getElementById("scdraw-exp-res-preset");
    if (resPreset) {
      resPreset.value = "custom";
      resPreset.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const outW = sr.getElementById("scdraw-exp-out-w");
    if (outW) {
      outW.value = "160";
      outW.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const outH = sr.getElementById("scdraw-exp-out-h");
    if (outH) {
      outH.value = "120";
      outH.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const qual = sr.getElementById("scdraw-exp-quality");
    if (qual) {
      qual.value = "85";
      qual.dispatchEvent(new MockEvent("input", { bubbles: true }));
    }
    const gifEngine = sr.getElementById("scdraw-exp-gif-engine");
    if (gifEngine) {
      gifEngine.value = "native";
      gifEngine.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const dither = sr.getElementById("scdraw-exp-dither");
    if (dither) {
      dither.value = "bayer";
      dither.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const colors = sr.getElementById("scdraw-exp-colors");
    if (colors) {
      colors.value = "64";
      colors.dispatchEvent(new MockEvent("input", { bubbles: true }));
    }
    const delta = sr.getElementById("scdraw-exp-delta");
    if (delta) {
      delta.checked = true;
      delta.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const lossy = sr.getElementById("scdraw-exp-lossy");
    if (lossy) {
      lossy.value = "0";
      lossy.dispatchEvent(new MockEvent("input", { bubbles: true }));
    }
    const resize = sr.getElementById("scdraw-exp-resize");
    if (resize) {
      resize.value = "0";
      resize.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const svgEngine = sr.getElementById("scdraw-exp-svg-engine");
    if (svgEngine) {
      svgEngine.value = "smil";
      svgEngine.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const incAudio = sr.getElementById("scdraw-exp-include-audio");
    if (incAudio) {
      incAudio.checked = true;
      incAudio.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const audioBr = sr.getElementById("scdraw-exp-audio-bitrate");
    if (audioBr) {
      audioBr.value = "128";
      audioBr.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }

    // Switch to SVG and run press export (works natively in Node!)
    if (fmt) {
      fmt.value = "svg";
      fmt.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    await el._runPress();

    sr.getElementById("scdraw-exp-download")?.click();
    sr.getElementById("scdraw-exp-audio-clear")?.click();

    el.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawExportPanel: all listeners, bg, audio file, press, opfs, and share", async () => {
  const dom = installMockDom();
  const savedNav = globalThis.navigator;
  try {
    const { root } = createMockOpfsRoot();
    Object.defineProperty(globalThis, "navigator", {
      value: {
        storage: { getDirectory: async () => root },
        canShare: () => true,
        share: async () => {},
      },
      configurable: true,
    });

    scdraw.newAnimationDocument({ mode: "vector", width: 100, height: 80 });
    scdraw.dispatchAnimationCommand({ type: "add_frame" });

    const el = dom.mount(ShadowClawDrawExportPanel, {
      tagName: "shadow-claw-draw-export-panel",
    });
    const sr = el.shadowRoot;

    // Transparent bg toggle & solid color picker
    const bgTrans = sr.getElementById("scdraw-exp-bg-transparent");
    if (bgTrans) {
      bgTrans.checked = true;
      bgTrans.dispatchEvent(new MockEvent("change", { bubbles: true }));
      bgTrans.checked = false;
      bgTrans.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const bgCol = sr.getElementById("scdraw-exp-bg-color");
    if (bgCol) {
      bgCol.value = "#123456";
      bgCol.dispatchEvent(new MockEvent("input", { bubbles: true }));
    }

    // Resolution, colors, lossy, svg-interp, sheet-cols, audio load/file
    const res = sr.getElementById("scdraw-exp-resolution");
    if (res) {
      res.value = "720p";
      res.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const colors = sr.getElementById("scdraw-exp-colors");
    if (colors) {
      colors.value = "64";
      colors.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const lossy = sr.getElementById("scdraw-exp-lossy");
    if (lossy) {
      lossy.value = "30";
      lossy.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const interp = sr.getElementById("scdraw-exp-svg-interp");
    if (interp) {
      interp.checked = true;
      interp.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const cols = sr.getElementById("scdraw-exp-sheet-cols");
    if (cols) {
      cols.value = "4";
      cols.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }

    sr.getElementById("scdraw-exp-audio-load")?.click();
    const audioFile = sr.getElementById("scdraw-exp-audio-file");
    if (audioFile) {
      const f = new Blob([new Uint8Array([1, 2, 3])], { type: "audio/webm" });
      f.name = "track.webm";
      audioFile.files = [f];
      audioFile.dispatchEvent(new MockEvent("change", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 10));
    }

    // Press button + OPFS save + Share (svg format)
    const fmt = sr.getElementById("scdraw-exp-format");
    if (fmt) {
      fmt.value = "svg";
      fmt.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    sr.getElementById("scdraw-exp-press")?.click();
    await new Promise((r) => setTimeout(r, 20));
    sr.getElementById("scdraw-exp-opfs")?.click();
    await new Promise((r) => setTimeout(r, 20));
    sr.getElementById("scdraw-exp-share")?.click();
    await new Promise((r) => setTimeout(r, 10));

    // Sync UI with exporting progress & audio present
    scdraw.exportProgress.set({
      active: true,
      progress: 0.5,
      stage: "Encoding...",
    });
    el._syncUI(
      scdraw.animationDoc.get(),
      scdraw.exportProgress.get(),
      scdraw.animationAudio.get(),
    );
    scdraw.exportProgress.set({ active: false, progress: 1, stage: "Done" });

    el.disconnectedCallback();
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

test("ShadowClawDrawExportPanel: sparse anim, gifski, video press, preview revoke, empty inputs, and error", async () => {
  const dom = installMockDom();
  const savedMR = globalThis.MediaRecorder;
  try {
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

    scdraw.newAnimationDocument({
      mode: "bitmap",
      width: 16,
      height: 16,
      background: "#ffffff",
    });
    scdraw.dispatchAnimationCommand({ type: "add_frame", delayMs: 20 });
    const el = dom.mount(ShadowClawDrawExportPanel, {
      tagName: "shadow-claw-draw-export-panel",
    });
    const sr = el.shadowRoot;

    // Sparse anim with missing exportSettings / background
    el._syncUI(
      { frames: [], width: 16, height: 16 },
      { active: false, progress: 0, stage: "" },
      null,
    );
    // gifski engine branch + custom resolution
    el._syncUI(
      {
        frames: scdraw.animationDoc.get().frames,
        width: 16,
        height: 16,
        background: "transparent",
        exportSettings: {
          format: "gif",
          gifEngine: "gifski",
          resolutionPreset: "custom",
          outputWidth: 32,
          outputHeight: 32,
        },
      },
      { active: false, progress: 0, stage: "" },
      null,
    );

    // Empty numeric input fallbacks
    for (const [id, ev] of [
      ["scdraw-exp-out-w", "change"],
      ["scdraw-exp-out-h", "change"],
      ["scdraw-exp-quality", "input"],
      ["scdraw-exp-colors", "change"],
      ["scdraw-exp-lossy", "change"],
      ["scdraw-exp-resize", "change"],
      ["scdraw-exp-sheet-cols", "change"],
      ["scdraw-exp-audio-bitrate", "change"],
    ]) {
      const inp = sr.getElementById(id);
      if (inp) {
        inp.value = "";
        inp.dispatchEvent(new MockEvent(ev, { bubbles: true }));
      }
    }

    // Video press (isVideo = true) twice to exercise _previewUrl revoke
    const fmt = sr.getElementById("scdraw-exp-format");
    if (fmt) {
      fmt.value = "webm";
      fmt.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    await el._runPress();
    await el._runPress();

    // Error branch in _runPress
    const origExport = scdraw.exportAnimation.bind(scdraw);
    scdraw.exportAnimation = async () => {
      throw new Error("encode exploded");
    };
    await el._runPress();
    scdraw.exportAnimation = origExport;

    el.disconnectedCallback();
  } finally {
    if (savedMR === undefined) delete globalThis.MediaRecorder;
    else globalThis.MediaRecorder = savedMR;
    dom.cleanup();
  }
});

test("ShadowClawDrawExportPanel: handles missing export download, disabled share, and failed OPFS save", async () => {
  const dom = installMockDom();
  const savedNav = globalThis.navigator;
  try {
    // ExportPanel: download with no _lastExport, share when canShare=false, opfs fail
    Object.defineProperty(globalThis, "navigator", {
      value: { canShare: () => false },
      configurable: true,
    });
    const ep = dom.mount(ShadowClawDrawExportPanel, {
      tagName: "shadow-claw-draw-export-panel",
    });
    ep.shadowRoot.getElementById("scdraw-exp-download")?.click();
    ep.shadowRoot.getElementById("scdraw-exp-share")?.click();
    ep.shadowRoot.getElementById("scdraw-exp-opfs")?.click();
    await new Promise((r) => setTimeout(r, 15));
    ep.disconnectedCallback();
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

test("ShadowClawDrawExportPanel: handles invalid audio file read, share rejection, and hasAudio metadata", async () => {
  const dom = installMockDom();
  const savedNav = globalThis.navigator;
  try {
    Object.defineProperty(globalThis, "navigator", {
      value: {
        canShare: () => true,
        share: async () => {
          throw new Error("share cancelled");
        },
      },
      configurable: true,
    });
    const ep = dom.mount(ShadowClawDrawExportPanel, {
      tagName: "shadow-claw-draw-export-panel",
    });
    const af = ep.shadowRoot.getElementById("scdraw-exp-audio-file");
    if (af) {
      af.files = [];
      af.dispatchEvent(new MockEvent("change", { bubbles: true }));
      af.files = [
        {
          arrayBuffer: async () => {
            throw new Error("read err");
          },
        },
      ];
      af.dispatchEvent(new MockEvent("change", { bubbles: true }));
      await new Promise((r) => setTimeout(r, 10));
    }
    const origExport = scdraw.exportAnimation.bind(scdraw);
    scdraw.exportAnimation = async () => ({
      bytes: new Uint8Array([1, 2, 3]),
      mimeType: "video/webm",
      extension: "webm",
      engineUsed: "native",
      hasAudio: true,
    });
    await ep._runPress();
    ep.shadowRoot.getElementById("scdraw-exp-share")?.click();
    await new Promise((r) => setTimeout(r, 10));
    scdraw.exportAnimation = origExport;
    ep.disconnectedCallback();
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
