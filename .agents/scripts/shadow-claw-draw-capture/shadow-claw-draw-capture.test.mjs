import test from "node:test";
import assert from "node:assert/strict";
import { installMockDom } from "../../../test/helpers/mock-dom.mjs";
import { recordMediaStream } from "./record-media-stream.js";
import { extractFramesFromVideoBlob } from "./extract-frames-from-video-blob.js";
import { getMediaDevices } from "./get-media-devices.js";
import { isScreenCaptureSupported } from "./is-screen-capture-supported.js";
import { isWebcamCaptureSupported } from "./is-webcam-capture-supported.js";
import { isMicrophoneCaptureSupported } from "./is-microphone-capture-supported.js";
import { buildAudioConstraints } from "./build-audio-constraints.js";
import { buildVideoConstraints } from "./build-video-constraints.js";
import { selectRecorderMimeType } from "./select-recorder-mime-type.js";
import { startScreenCapture } from "./start-screen-capture.js";
import { startWebcamCapture } from "./start-webcam-capture.js";
import { startMicrophoneCapture } from "./start-microphone-capture.js";
import { stopMediaStream } from "./stop-media-stream.js";
import { listAudioInputDevices } from "./list-audio-input-devices.js";

test("Capture: audio constraints, video resolution constraints, mic/webcam/screen capture, and MIME negotiation", async () => {
  assert.equal(typeof isMicrophoneCaptureSupported(), "boolean");
  assert.equal(buildAudioConstraints({ enabled: false }), false);
  assert.deepEqual(
    buildAudioConstraints({ enabled: true, deviceId: "mic-1" }),
    {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      deviceId: { exact: "mic-1" },
    },
  );

  assert.equal(buildVideoConstraints("source"), true);
  assert.deepEqual(buildVideoConstraints("source", { cursor: "always" }), {
    cursor: "always",
  });
  assert.deepEqual(buildVideoConstraints("720p", { cursor: "always" }), {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    cursor: "always",
  });
  assert.deepEqual(buildVideoConstraints("480p"), {
    width: { ideal: 854 },
    height: { ideal: 480 },
  });
  assert.deepEqual(buildVideoConstraints("1080p"), {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
  });

  const prevMediaRecorder = globalThis.MediaRecorder;
  try {
    globalThis.MediaRecorder = {
      isTypeSupported: (mime) =>
        mime === "video/webm;codecs=vp8,opus" ||
        mime === "video/webm;codecs=vp9" ||
        mime === "audio/webm;codecs=opus",
    };
    assert.equal(
      selectRecorderMimeType({ hasVideo: true, hasAudio: true }),
      "video/webm;codecs=vp8,opus",
    );
    assert.equal(
      selectRecorderMimeType({ hasVideo: true, hasAudio: false }),
      "video/webm;codecs=vp9",
    );
    assert.equal(
      selectRecorderMimeType({ hasVideo: false, hasAudio: true }),
      "audio/webm;codecs=opus",
    );
  } finally {
    globalThis.MediaRecorder = prevMediaRecorder;
  }

  const makeTrack = (kind, id) => ({
    kind,
    id,
    stopped: false,
    stop() {
      this.stopped = true;
    },
  });
  const calls = [];
  const screenVid = makeTrack("video", "sv1");
  const screenAud = makeTrack("audio", "sa1");
  const micAud = makeTrack("audio", "ma1");
  const camVid = makeTrack("video", "cv1");
  const camAud = makeTrack("audio", "ca1");

  const fakeMediaDevices = {
    enumerateDevices: async () => [
      { kind: "videoinput", deviceId: "cam-1", label: "FaceTime" },
      { kind: "audioinput", deviceId: "mic-1", label: "USB Mic" },
      { kind: "audioinput", deviceId: "mic-2", label: "" },
    ],
    getDisplayMedia: async (opts) => {
      calls.push({ method: "getDisplayMedia", opts });
      return {
        getTracks: () => [screenVid, screenAud],
        getVideoTracks: () => [screenVid],
        getAudioTracks: () => [screenAud],
      };
    },
    getUserMedia: async (opts) => {
      calls.push({ method: "getUserMedia", opts });
      if (opts.video) {
        return {
          getTracks: () => [camVid, camAud],
          getVideoTracks: () => [camVid],
          getAudioTracks: () => [camAud],
        };
      }
      return {
        getTracks: () => [micAud],
        getVideoTracks: () => [],
        getAudioTracks: () => [micAud],
      };
    },
  };

  const devices = await listAudioInputDevices(fakeMediaDevices);
  assert.deepEqual(devices, [
    { deviceId: "mic-1", label: "USB Mic" },
    { deviceId: "mic-2", label: "Microphone 2" },
  ]);

  const camStream = await startWebcamCapture({
    includeMicrophone: true,
    audioDeviceId: "mic-1",
    resolutionPreset: "720p",
    mediaDevices: fakeMediaDevices,
  });
  assert.equal(camStream.getVideoTracks().length, 1);
  assert.deepEqual(calls[0], {
    method: "getUserMedia",
    opts: {
      video: { width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        deviceId: { exact: "mic-1" },
      },
    },
  });

  const micStream = await startMicrophoneCapture({
    audioDeviceId: "mic-1",
    mediaDevices: fakeMediaDevices,
  });
  assert.equal(micStream.getAudioTracks().length, 1);
  assert.deepEqual(calls[1], {
    method: "getUserMedia",
    opts: {
      video: false,
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        deviceId: { exact: "mic-1" },
      },
    },
  });

  const mergedScreen = await startScreenCapture({
    includeSystemAudio: true,
    includeMicrophone: true,
    audioDeviceId: "mic-1",
    resolutionPreset: "1080p",
    mediaDevices: fakeMediaDevices,
  });
  assert.equal(calls[2].method, "getDisplayMedia");
  assert.deepEqual(calls[2].opts, {
    video: {
      width: { ideal: 1920 },
      height: { ideal: 1080 },
      cursor: "always",
    },
    audio: true,
  });
  assert.equal(calls[3].method, "getUserMedia");
  assert.equal(mergedScreen.getVideoTracks().length, 1);
  assert.ok(mergedScreen.getAudioTracks().length >= 1);

  stopMediaStream(mergedScreen);
  assert.equal(screenVid.stopped, true);
  assert.equal(screenAud.stopped, true);
  assert.equal(micAud.stopped, true);
});

test("Capture: recordMediaStream, extractFramesFromVideoBlob, and media device branches", async () => {
  const dom = installMockDom();
  const savedMR = globalThis.MediaRecorder;
  const savedNav = globalThis.navigator;
  try {
    // Missing MediaRecorder throws
    delete globalThis.MediaRecorder;
    assert.throws(
      () =>
        recordMediaStream({
          getVideoTracks: () => [],
          getAudioTracks: () => [],
        }),
      /MediaRecorder/,
    );

    // Mock MediaRecorder
    const recorders = [];
    class FakeMediaRecorder {
      static isTypeSupported(t) {
        return t.includes("webm");
      }
      constructor(stream, opts) {
        this.stream = stream;
        this.opts = opts;
        this.state = "inactive";
        this.ondataavailable = null;
        this.onstop = null;
        this.onerror = null;
        recorders.push(this);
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
    globalThis.MediaRecorder = FakeMediaRecorder;

    assert.ok(
      selectRecorderMimeType({ hasVideo: true, hasAudio: false }).includes(
        "webm",
      ),
    );
    assert.ok(
      selectRecorderMimeType({ hasVideo: false, hasAudio: true }).includes(
        "webm",
      ),
    );

    const fakeStream = {
      getVideoTracks: () => [{ stop() {} }],
      getAudioTracks: () => [{ stop() {} }],
      getTracks: () => [{ stop() {} }],
    };

    // Immediate recording (delay=0) + manual stop
    const states = [];
    const ctrl = recordMediaStream(fakeStream, {
      startDelaySec: 0,
      timerSec: 0,
      videoBitsPerSecond: 1000000,
      audioBitsPerSecond: 128000,
      onStateChange: (s) => states.push(s),
    });
    ctrl.stop();
    const res = await ctrl.promise;
    assert.ok(res.blob);
    assert.equal(res.hasVideo, true);
    assert.ok(states.includes("recording"));
    assert.ok(states.includes("recorded"));

    // Countdown + cancel
    const countdowns = [];
    const ctrl2 = recordMediaStream(fakeStream, {
      startDelaySec: 3,
      timerSec: 5,
      onCountdown: (n, label) => countdowns.push({ n, label }),
      onTick: () => {},
    });
    assert.equal(countdowns[0].label, "Ready");
    ctrl2.cancel();
    const res2 = await ctrl2.promise;
    assert.equal(res2.blob, null);

    // Error path
    const ctrl3 = recordMediaStream(fakeStream, {
      startDelaySec: 0,
      timerSec: 0,
    });
    const lastRec = recorders[recorders.length - 1];
    lastRec.onerror({ error: new Error("boom") });
    await assert.rejects(ctrl3.promise, /boom/);

    // extractFramesFromVideoBlob
    const origCreate = dom.document.createElement.bind(dom.document);
    dom.document.createElement = (tag) => {
      const el = origCreate(tag);
      if (tag === "video") {
        el.duration = 0.2;
        el.videoWidth = 640;
        el.videoHeight = 360;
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
    const extracted = await extractFramesFromVideoBlob(
      new Blob([new Uint8Array([1, 2])], { type: "video/webm" }),
      {
        fps: 10,
        startSec: 0,
        endSec: 0.2,
        maxWidth: 320,
        maxFrames: 5,
        onProgress: () => {},
      },
    );
    assert.equal(extracted.width, 320);
    assert.ok(extracted.frames.length >= 2);

    // Media devices & support checks
    Object.defineProperty(globalThis, "navigator", {
      value: {
        mediaDevices: {
          getDisplayMedia: async () => fakeStream,
          getUserMedia: async () => fakeStream,
          enumerateDevices: async () => [
            { kind: "audioinput", deviceId: "mic1", label: "USB Mic" },
            { kind: "audioinput", deviceId: "mic2", label: "" },
          ],
        },
      },
      configurable: true,
    });
    assert.equal(isScreenCaptureSupported(), true);
    assert.equal(isWebcamCaptureSupported(), true);
    assert.ok(getMediaDevices());
    const mics = await listAudioInputDevices();
    assert.equal(mics.length, 2);
    const scr = await startScreenCapture({
      audioMode: "mic",
      videoResolution: "720p",
    });
    stopMediaStream(scr);
    const cam = await startWebcamCapture({
      includeAudio: true,
      videoResolution: "480p",
    });
    stopMediaStream(cam);
    const mic = await startMicrophoneCapture({ audioDeviceId: "mic1" });
    stopMediaStream(mic);
    stopMediaStream(null);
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

test("Capture: unsupported mediaDevices errors, screen audio modes, video decode error, and countdown stop", async () => {
  const dom = installMockDom();
  const savedNav = globalThis.navigator;
  const savedMR = globalThis.MediaRecorder;
  try {
    const origCreate = dom.document.createElement.bind(dom.document);
    // Capture unsupported errors when mediaDevices missing
    Object.defineProperty(globalThis, "navigator", {
      value: {},
      configurable: true,
    });
    await assert.rejects(
      () => startScreenCapture({}),
      /Screen capture|getDisplayMedia|unavailable/i,
    );
    await assert.rejects(
      () => startWebcamCapture({}),
      /Webcam|getUserMedia|unavailable/i,
    );
    await assert.rejects(
      () => startMicrophoneCapture({}),
      /Microphone|getUserMedia|unavailable/i,
    );

    // Screen capture with system and both audio modes + mic error fallback
    const fakeTrack = () => ({ stop() {}, kind: "video" });
    Object.defineProperty(globalThis, "navigator", {
      value: {
        mediaDevices: {
          getDisplayMedia: async () => ({
            getVideoTracks: () => [fakeTrack()],
            getAudioTracks: () => [fakeTrack()],
            getTracks: () => [fakeTrack()],
            addTrack() {},
          }),
          getUserMedia: async () => {
            throw new Error("mic denied");
          },
        },
      },
      configurable: true,
    });
    const sBoth = await startScreenCapture({
      audioMode: "both",
      videoResolution: "1080p",
    });
    assert.ok(sBoth);
    const sSys = await startScreenCapture({
      audioMode: "system",
      videoResolution: "480p",
    });
    assert.ok(sSys);

    // extractFramesFromVideoBlob error branches (no blob + video.onerror + Infinity duration)
    await assert.rejects(
      () => extractFramesFromVideoBlob(null),
      /requires a browser DOM/,
    );
    dom.document.createElement = (tag) => {
      const el = origCreate(tag);
      if (tag === "video") {
        Object.defineProperty(el, "src", {
          get: () => "",
          set: () => queueMicrotask(() => el.onerror?.()),
        });
      }
      return el;
    };
    await assert.rejects(
      () => extractFramesFromVideoBlob(new Blob([new Uint8Array([1])])),
      /Failed to decode video/,
    );

    // recordMediaStream stop before recording started (during countdown)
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
        this.onstop?.();
      }
    }
    globalThis.MediaRecorder = FakeMR;
    const ctrl = recordMediaStream(
      { getVideoTracks: () => [fakeTrack()], getAudioTracks: () => [] },
      {
        startDelaySec: 2,
        timerSec: 2,
        onCountdown: () => {},
        onStateChange: () => {},
      },
    );
    ctrl.stop();
    const res = await ctrl.promise;
    assert.equal(res.blob, null);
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

test("Capture: selectRecorderMimeType, listAudioInputDevices, and stopMediaStream handle missing APIs and errors", async () => {
  const savedMR = globalThis.MediaRecorder;
  const savedNav = globalThis.navigator;
  try {
    delete globalThis.MediaRecorder;
    assert.ok(selectRecorderMimeType({ hasVideo: true, hasAudio: false }));
    globalThis.MediaRecorder = { isTypeSupported: () => false };
    assert.ok(selectRecorderMimeType({ hasVideo: false, hasAudio: true }));
    Object.defineProperty(globalThis, "navigator", {
      value: {},
      configurable: true,
    });
    assert.deepEqual(await listAudioInputDevices(), []);
    Object.defineProperty(globalThis, "navigator", {
      value: {
        mediaDevices: {
          enumerateDevices: async () => {
            throw new Error("fail");
          },
        },
      },
      configurable: true,
    });
    assert.deepEqual(await listAudioInputDevices(), []);
    stopMediaStream({
      getTracks: () => [
        {
          stop() {
            throw new Error("ignore");
          },
        },
      ],
    });
  } finally {
    if (savedMR === undefined) delete globalThis.MediaRecorder;
    else globalThis.MediaRecorder = savedMR;
    if (savedNav === undefined) delete globalThis.navigator;
    else
      Object.defineProperty(globalThis, "navigator", {
        value: savedNav,
        configurable: true,
      });
  }
});

test("Capture: extractFramesFromVideoBlob resolves Infinity duration via seek probing", async () => {
  const dom = installMockDom();
  try {
    const origCreate = dom.document.createElement.bind(dom.document);
    dom.document.createElement = (tag) => {
      const el = origCreate(tag);
      if (tag === "video") {
        el.duration = Infinity;
        el.videoWidth = 0;
        el.videoHeight = 0;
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
            if (v > 1000) el.duration = 0.15;
            queueMicrotask(() => el.onseeked?.());
          },
        });
      }
      return el;
    };
    const ext = await extractFramesFromVideoBlob(
      new Blob([new Uint8Array([1, 2])]),
      { fps: 0, maxWidth: 0, maxFrames: 2 },
    );
    assert.ok(ext.frames.length >= 1);
    dom.document.createElement = origCreate;
  } finally {
    dom.cleanup();
  }
});

test("Capture: recordMediaStream completes full countdown, interval ticks, and auto-stop", async () => {
  const dom = installMockDom();
  const savedMR = globalThis.MediaRecorder;
  const savedSetTimeout = globalThis.setTimeout;
  const savedSetInterval = globalThis.setInterval;
  const savedClearTimeout = globalThis.clearTimeout;
  const savedClearInterval = globalThis.clearInterval;
  try {
    // Fast timers for recordMediaStream full countdown (4->3 Ready->2 Set->1 Go->0->record->tick->auto-stop)
    let tid = 1;
    const timeouts = new Map();
    const intervals = new Map();
    globalThis.setTimeout = (fn) => {
      const id = tid++;
      timeouts.set(id, fn);
      return id;
    };
    globalThis.clearTimeout = (id) => {
      timeouts.delete(id);
    };
    globalThis.setInterval = (fn) => {
      const id = tid++;
      intervals.set(id, fn);
      return id;
    };
    globalThis.clearInterval = (id) => {
      intervals.delete(id);
    };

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

    const labels = [];
    const ticks = [];
    const ctrl = recordMediaStream(
      { getVideoTracks: () => [{ stop() {} }], getAudioTracks: () => [] },
      {
        startDelaySec: 4,
        timerSec: 2,
        onCountdown: (_n, lbl) => labels.push(lbl),
        onTick: (n) => ticks.push(n),
        onStateChange: () => {},
      },
    );
    // Drain countdown timeouts & tick interval & auto-stop timeout
    for (let step = 0; step < 10; step++) {
      for (const [id, fn] of [...intervals.entries()]) fn();
      for (const [id, fn] of [...timeouts.entries()]) {
        timeouts.delete(id);
        fn();
      }
    }
    const recRes = await ctrl.promise;
    assert.ok(recRes.blob);
    assert.ok(
      labels.includes("Ready") &&
        labels.includes("Set") &&
        labels.includes("Go"),
    );
    assert.ok(ticks.length >= 1);

    // Restore real timers
    globalThis.setTimeout = savedSetTimeout;
    globalThis.setInterval = savedSetInterval;
    globalThis.clearTimeout = savedClearTimeout;
    globalThis.clearInterval = savedClearInterval;
  } finally {
    globalThis.setTimeout = savedSetTimeout;
    globalThis.setInterval = savedSetInterval;
    globalThis.clearTimeout = savedClearTimeout;
    globalThis.clearInterval = savedClearInterval;
    if (savedMR === undefined) delete globalThis.MediaRecorder;
    else globalThis.MediaRecorder = savedMR;
    dom.cleanup();
  }
});

test("Capture: startScreenCapture handles audioMode none and mic attachment", async () => {
  const savedNav = globalThis.navigator;
  try {
    const fakeStream = {
      getVideoTracks: () => [{ stop() {} }],
      getAudioTracks: () => [],
      getTracks: () => [{ stop() {} }],
      addTrack() {},
    };
    Object.defineProperty(globalThis, "navigator", {
      value: {
        mediaDevices: {
          getDisplayMedia: async () => fakeStream,
          getUserMedia: async () => fakeStream,
        },
      },
      configurable: true,
    });
    const sNone = await startScreenCapture({ audioMode: "none" });
    assert.ok(sNone);
    const sMicOk = await startScreenCapture({
      audioMode: "mic",
      audioDeviceId: "mic1",
    });
    assert.ok(sMicOk);
  } finally {
    if (savedNav === undefined) delete globalThis.navigator;
    else
      Object.defineProperty(globalThis, "navigator", {
        value: savedNav,
        configurable: true,
      });
  }
});
