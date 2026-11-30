import test from "node:test";
import { installMockDom, MockEvent } from "../../../test/helpers/mock-dom.mjs";
import { scdraw } from "../shadow-claw-draw-engine/scdraw.js";
import { ShadowClawDrawCapturePanel } from "./shadow-claw-draw-capture-panel.js";

test("DOM: ShadowClawDrawCapturePanel screen/webcam/mic capture, recording, audio file, and extract", async () => {
  const dom = installMockDom();
  const savedMR = globalThis.MediaRecorder;
  const savedNav = globalThis.navigator;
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

    const fakeStream = {
      getVideoTracks: () => [{ stop() {} }],
      getAudioTracks: () => [{ stop() {} }],
      getTracks: () => [{ stop() {} }],
    };
    Object.defineProperty(globalThis, "navigator", {
      value: {
        mediaDevices: {
          getDisplayMedia: async () => fakeStream,
          getUserMedia: async () => fakeStream,
          enumerateDevices: async () => [
            { kind: "audioinput", deviceId: "mic1", label: "Studio Mic" },
          ],
        },
      },
      configurable: true,
    });

    const el = dom.mount(ShadowClawDrawCapturePanel, {
      tagName: "shadow-claw-draw-capture-panel",
    });
    const sr = el.shadowRoot;

    // Select controls
    const audioMode = sr.getElementById("scdraw-cap-audio-mode");
    if (audioMode) {
      audioMode.value = "mic";
      audioMode.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const capRes = sr.getElementById("scdraw-cap-res");
    if (capRes) {
      capRes.value = "720p";
      capRes.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }

    // Screen, webcam, mic buttons
    sr.getElementById("scdraw-cap-screen")?.click();
    await new Promise((r) => setTimeout(r, 10));
    sr.getElementById("scdraw-cap-webcam")?.click();
    await new Promise((r) => setTimeout(r, 10));
    sr.getElementById("scdraw-cap-mic")?.click();
    await new Promise((r) => setTimeout(r, 10));

    // Record (delay=0) and stop
    const delayIn = sr.getElementById("scdraw-cap-delay");
    if (delayIn) delayIn.value = "0";
    const timerIn = sr.getElementById("scdraw-cap-timer");
    if (timerIn) timerIn.value = "0";
    sr.getElementById("scdraw-cap-record")?.click();
    await new Promise((r) => setTimeout(r, 10));
    sr.getElementById("scdraw-cap-stop")?.click();
    await new Promise((r) => setTimeout(r, 10));

    // PiP toggle
    sr.getElementById("scdraw-cap-pip")?.click();
    await new Promise((r) => setTimeout(r, 5));

    // Load & clear audio track
    const audioFileIn = sr.getElementById("scdraw-cap-audio-file");
    if (audioFileIn) {
      const f = new Blob([new Uint8Array([1, 2, 3])], { type: "audio/webm" });
      f.name = "voice.webm";
      audioFileIn.files = [f];
      audioFileIn.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    sr.getElementById("scdraw-cap-audio-clear")?.click();

    el.disconnectedCallback();
  } finally {
    if (savedMR === undefined) delete globalThis.MediaRecorder;
    else globalThis.MediaRecorder = savedMR;
    if (savedNav === undefined) delete globalThis.navigator;
    else
      Object.defineProperty(globalThis, "navigator", {
        value: savedNav,
        configurable: true,
      });
    dom.cleanup();
  }
});

test("ShadowClawDrawCapturePanel: capture, extract, and audio load error paths without media devices", async () => {
  const dom = installMockDom();
  try {
    const cp = dom.mount(ShadowClawDrawCapturePanel, {
      tagName: "shadow-claw-draw-capture-panel",
    });
    cp.shadowRoot.getElementById("scdraw-cap-screen")?.click();
    cp.shadowRoot.getElementById("scdraw-cap-webcam")?.click();
    cp.shadowRoot.getElementById("scdraw-cap-mic")?.click();
    cp.shadowRoot.getElementById("scdraw-cap-extract")?.click();
    cp.shadowRoot.getElementById("scdraw-cap-audio-load")?.click();
    await new Promise((r) => setTimeout(r, 10));
    cp.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawCapturePanel: audio-only mic recording, device persistence, and audio preview revoke", async () => {
  const dom = installMockDom();
  const savedMR = globalThis.MediaRecorder;
  const savedNav = globalThis.navigator;
  try {
    // CapturePanel: audio-only mic recording + double audio sync + device selection persistence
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
          data: new Blob([new Uint8Array([1, 2, 3])], { type: "audio/webm" }),
        });
        this.onstop?.();
      }
    }
    globalThis.MediaRecorder = FakeMR;
    const audioOnlyStream = {
      getVideoTracks: () => [],
      getAudioTracks: () => [{ stop() {} }],
      getTracks: () => [{ stop() {} }],
    };
    Object.defineProperty(globalThis, "navigator", {
      value: {
        mediaDevices: {
          getUserMedia: async () => audioOnlyStream,
          enumerateDevices: async () => [
            { kind: "audioinput", deviceId: "mic1", label: "Mic 1" },
          ],
        },
      },
      configurable: true,
    });
    const cp = dom.mount(ShadowClawDrawCapturePanel, {
      tagName: "shadow-claw-draw-capture-panel",
    });
    const sr = cp.shadowRoot;
    const micSel = sr.getElementById("scdraw-cap-mic-device");
    if (micSel) micSel.value = "mic1";
    await cp._refreshAudioDevices();
    sr.getElementById("scdraw-cap-mic")?.click();
    await new Promise((r) => setTimeout(r, 10));
    const dIn = sr.getElementById("scdraw-cap-delay");
    if (dIn) dIn.value = "0";
    const tIn = sr.getElementById("scdraw-cap-timer");
    if (tIn) tIn.value = "0";
    sr.getElementById("scdraw-cap-record")?.click();
    await new Promise((r) => setTimeout(r, 10));
    sr.getElementById("scdraw-cap-stop")?.click();
    await new Promise((r) => setTimeout(r, 15));
    // Trigger _syncAudioUI twice to hit revokeObjectURL branch
    scdraw.setAnimationAudio({
      bytes: new Uint8Array([4, 5, 6]),
      name: "b.webm",
      mimeType: "audio/webm",
    });
    cp._syncAudioUI(scdraw.animationAudio.get());
    cp._syncAudioUI(scdraw.animationAudio.get());
    cp.disconnectedCallback();
  } finally {
    if (savedMR === undefined) delete globalThis.MediaRecorder;
    else globalThis.MediaRecorder = savedMR;
    if (savedNav === undefined) delete globalThis.navigator;
    else
      Object.defineProperty(globalThis, "navigator", {
        value: savedNav,
        configurable: true,
      });
    dom.cleanup();
  }
});

test("ShadowClawDrawCapturePanel: triggers frame extraction when _recordedBlob is present", async () => {
  const dom = installMockDom();
  try {
    const cp = dom.mount(ShadowClawDrawCapturePanel, {
      tagName: "shadow-claw-draw-capture-panel",
    });
    cp._recordedBlob = new Blob([new Uint8Array([1, 2, 3])], {
      type: "video/webm",
    });
    cp.shadowRoot.getElementById("scdraw-cap-extract")?.click();
    await new Promise((r) => setTimeout(r, 10));
    cp.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawCapturePanel: extracts frames from recorded video and handles PiP exit", async () => {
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
    const vidBlob = new Blob([new Uint8Array([1, 2, 3])], {
      type: "video/webm",
    });
    vidBlob.name = "clip.webm";
    // CapturePanel: extract frames from recorded video + PiP exit
    const cp = dom.mount(ShadowClawDrawCapturePanel, {
      tagName: "shadow-claw-draw-capture-panel",
    });
    cp._recordedBlob = vidBlob;
    cp.shadowRoot.getElementById("scdraw-cap-extract")?.click();
    await new Promise((r) => setTimeout(r, 25));
    dom.document.pictureInPictureElement =
      cp.shadowRoot.getElementById("scdraw-cap-video");
    cp.shadowRoot.getElementById("scdraw-cap-pip")?.click();
    await new Promise((r) => setTimeout(r, 5));
    cp.disconnectedCallback();
    dom.document.createElement = origCreate;
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawCapturePanel: handles missing stream record, audio read errors, and video URL revocation", async () => {
  const dom = installMockDom();
  const savedMR = globalThis.MediaRecorder;
  const savedNav = globalThis.navigator;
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
          data: new Blob([new Uint8Array([1, 2])], { type: "video/webm" }),
        });
        this.onstop?.();
      }
    }
    globalThis.MediaRecorder = FakeMR;
    const fakeVidStream = {
      getVideoTracks: () => [{ stop() {} }],
      getAudioTracks: () => [],
      getTracks: () => [{ stop() {} }],
    };
    Object.defineProperty(globalThis, "navigator", {
      value: {
        mediaDevices: {
          getDisplayMedia: async () => fakeVidStream,
          getUserMedia: async () => fakeVidStream,
        },
      },
      configurable: true,
    });
    const cp = dom.mount(ShadowClawDrawCapturePanel, {
      tagName: "shadow-claw-draw-capture-panel",
    });
    cp.shadowRoot.getElementById("scdraw-cap-record")?.click(); // no stream guard
    const caf = cp.shadowRoot.getElementById("scdraw-cap-audio-file");
    if (caf) {
      caf.files = [];
      caf.dispatchEvent(new MockEvent("change", { bubbles: true }));
      caf.files = [
        {
          arrayBuffer: async () => {
            throw new Error("cap audio fail");
          },
        },
      ];
      caf.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    cp.shadowRoot.getElementById("scdraw-cap-delay").value = "0";
    cp.shadowRoot.getElementById("scdraw-cap-timer").value = "0";
    cp.shadowRoot.getElementById("scdraw-cap-screen")?.click();
    await new Promise((r) => setTimeout(r, 10));
    cp.shadowRoot.getElementById("scdraw-cap-record")?.click();
    cp.shadowRoot.getElementById("scdraw-cap-stop")?.click();
    await new Promise((r) => setTimeout(r, 10));
    // Record a second time to hit revokeObjectURL on this._videoUrl
    cp.shadowRoot.getElementById("scdraw-cap-screen")?.click();
    await new Promise((r) => setTimeout(r, 10));
    cp.shadowRoot.getElementById("scdraw-cap-record")?.click();
    cp.shadowRoot.getElementById("scdraw-cap-stop")?.click();
    await new Promise((r) => setTimeout(r, 10));
    cp.disconnectedCallback();
  } finally {
    if (savedMR === undefined) delete globalThis.MediaRecorder;
    else globalThis.MediaRecorder = savedMR;
    if (savedNav === undefined) delete globalThis.navigator;
    else
      Object.defineProperty(globalThis, "navigator", {
        value: savedNav,
        configurable: true,
      });
    dom.cleanup();
  }
});
