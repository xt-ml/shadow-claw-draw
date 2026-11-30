import test from "node:test";
import assert from "node:assert/strict";
import { installMockDom } from "../../../test/helpers/mock-dom.mjs";
import { canvasToPngUint8Array } from "./canvas-to-png-uint8-array.js";
import { decodeApngFile } from "./decode-apng-file.js";
import { resolveObjectURL } from "node:buffer";
import { CDN_URLS } from "./cdn-urls.js";
import { toExactArrayBuffer } from "./to-exact-array-buffer.js";
import { createModuleWorkerBlobUrl } from "./create-module-worker-blob-url.js";
import { loadFfmpegInstance } from "./load-ffmpeg-instance.js";
import { resolveOutputDimensions } from "./resolve-output-dimensions.js";
import { qualityToCrf } from "./quality-to-crf.js";
import { computeVideoBitsPerSecond } from "./compute-video-bits-per-second.js";
import { encodeAnimationToGif } from "./encode-animation-to-gif.js";
import { encodeAnimationToVideo } from "./encode-animation-to-video.js";
import { encodeAnimationToSvg } from "./encode-animation-to-svg.js";
import { encodeAnimationToSpriteSheet } from "./encode-animation-to-sprite-sheet.js";
import { encodeAnimationToApng } from "./encode-animation-to-apng.js";
import { decodeGifFile } from "./decode-gif-file.js";
import { FakeCanvasElement } from "../../../test/helpers/fake-canvas-context.mjs";

const createFakeCanvasFactory = () => (w, h) => {
  const c = new FakeCanvasElement(w, h);
  const ctx = c.getContext("2d");
  ctx.getImageData = () => ({
    width: c.width,
    height: c.height,
    data: new Uint8ClampedArray(ctx._buffer),
  });
  return c;
};

test("Encoders: native GIF, Animated SVG, Sprite Sheet, and injectable CDN adapters", async () => {
  const rgba0 = new Uint8ClampedArray(4 * 4 * 4).fill(255);
  const rgba1 = new Uint8ClampedArray(4 * 4 * 4);
  for (let i = 0; i < rgba1.length; i += 4) {
    rgba1[i] = 56;
    rgba1[i + 1] = 189;
    rgba1[i + 2] = 248;
    rgba1[i + 3] = 255;
  }

  // Native offline GIF encoding + decoding
  const gifRes = await encodeAnimationToGif(
    [
      { rgba: rgba0, delayMs: 90 },
      { rgba: rgba1, delayMs: 110 },
    ],
    { width: 4, height: 4, gifEngine: "native", dither: "bayer", colors: 16 },
  );
  assert.equal(gifRes.mimeType, "image/gif");
  assert.equal(gifRes.engineUsed, "native");
  const decoded = decodeGifFile(gifRes.bytes);
  assert.equal(decoded.frames.length, 2);

  // Injectable Gifski + Gifsicle mock pipeline
  let gifsicleCalled = false;
  const mockRes = await encodeAnimationToGif([{ rgba: rgba0, delayMs: 80 }], {
    width: 4,
    height: 4,
    gifEngine: "gifski",
    gifsicleLossy: 30,
    gifskiLoader:
      async () =>
      async ({ frames }) => {
        assert.equal(frames.length, 1);
        return encodeAnimationToGif([{ rgba: rgba0, delayMs: 80 }], {
          width: 4,
          height: 4,
          gifEngine: "native",
        }).then((r) => r.bytes);
      },
    gifsicleLoader:
      async () =>
      async ({ input, command }) => {
        gifsicleCalled = true;
        assert.equal(
          Object.prototype.toString.call(input[0].file),
          "[object ArrayBuffer]",
        );
        assert.ok(command[0].includes("--lossy=30"));
        return [{ arrayBuffer: async () => input[0].file }];
      },
  });
  assert.equal(gifsicleCalled, true);
  assert.equal(mockRes.engineUsed, "gifski+gifsicle");

  // Sprite sheet atlas
  const makeCanvas = createFakeCanvasFactory();
  const c0 = makeCanvas(8, 8);
  const c1 = makeCanvas(8, 8);
  const sheet = await encodeAnimationToSpriteSheet([c0, c1], {
    width: 8,
    height: 8,
    columns: 2,
    padding: 2,
    canvasFactory: makeCanvas,
  });
  assert.equal(sheet.atlas.frames.length, 2);
  assert.equal(sheet.atlas.sheetWidth, 18);
  assert.equal(sheet.atlas.sheetHeight, 8);
});

test("Encoders: toExactArrayBuffer returns an exact ArrayBuffer copy for Uint8Array views and slices", () => {
  const full = new Uint8Array([10, 20, 30, 40]);
  const fullBuf = toExactArrayBuffer(full);
  assert.equal(Object.prototype.toString.call(fullBuf), "[object ArrayBuffer]");
  assert.deepEqual(Array.from(new Uint8Array(fullBuf)), [10, 20, 30, 40]);

  const backing = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
  const slice = backing.subarray(2, 6);
  const sliceBuf = toExactArrayBuffer(slice);
  assert.equal(
    Object.prototype.toString.call(sliceBuf),
    "[object ArrayBuffer]",
  );
  assert.equal(sliceBuf.byteLength, 4);
  assert.deepEqual(Array.from(new Uint8Array(sliceBuf)), [3, 4, 5, 6]);

  const raw = new ArrayBuffer(3);
  assert.equal(toExactArrayBuffer(raw), raw);
});

test("Encoders: Gifsicle pipeline converts input to ArrayBuffer, accepts Blob output, and throws on empty result", async () => {
  const rgba = new Uint8ClampedArray(4 * 4 * 4).fill(255);
  let receivedType = null;
  const res = await encodeAnimationToGif([{ rgba, delayMs: 80 }], {
    width: 4,
    height: 4,
    gifEngine: "native",
    gifsicleLossy: 25,
    gifsicleLoader:
      async () =>
      async ({ input, command }) => {
        receivedType = Object.prototype.toString.call(input[0].file);
        assert.ok(command[0].includes("--lossy=25"));
        return [new Blob([input[0].file], { type: "image/gif" })];
      },
  });
  assert.equal(receivedType, "[object ArrayBuffer]");
  assert.equal(res.engineUsed, "native+gifsicle");
  assert.equal(decodeGifFile(res.bytes).frames.length, 1);

  await assert.rejects(
    encodeAnimationToGif([{ rgba, delayMs: 80 }], {
      width: 4,
      height: 4,
      gifEngine: "native",
      gifsicleLossy: 25,
      gifsicleLoader: async () => async () => null,
    }),
    /Gifsicle optimization failed/,
  );

  await assert.rejects(
    encodeAnimationToGif([{ rgba, delayMs: 80 }], {
      width: 4,
      height: 4,
      gifEngine: "native",
      gifsicleLossy: 25,
      gifsicleLoader: async () => async () => [],
    }),
    /Gifsicle optimization failed/,
  );
});

test("Encoders: FFmpeg loader uses same-origin module worker blob shim and cleans up blob URL", async () => {
  assert.equal(
    CDN_URLS.ffmpegWorker,
    "https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm/worker.js",
  );

  const blobUrl = createModuleWorkerBlobUrl(CDN_URLS.ffmpegWorker);
  assert.ok(blobUrl.startsWith("blob:"));
  try {
    const blob = resolveObjectURL(blobUrl);
    assert.ok(blob);
    assert.equal(await blob.text(), `import "${CDN_URLS.ffmpegWorker}";\n`);
  } finally {
    URL.revokeObjectURL(blobUrl);
  }

  let loadArgs = null;
  const revoked = [];
  const fakeInstance = {
    load: async (args) => {
      loadArgs = args;
    },
  };
  const loaded = await loadFfmpegInstance({
    importFfmpeg: async (url) => {
      assert.equal(url, CDN_URLS.ffmpeg);
      return {
        FFmpeg: class {
          constructor() {
            return fakeInstance;
          }
        },
      };
    },
    createWorkerBlobUrl: (workerUrl) => {
      assert.equal(workerUrl, CDN_URLS.ffmpegWorker);
      return "blob:http://127.0.0.1:8888/mock-worker";
    },
    revokeBlobUrl: (url) => revoked.push(url),
  });
  assert.equal(loaded, fakeInstance);
  assert.deepEqual(loadArgs, {
    classWorkerURL: "blob:http://127.0.0.1:8888/mock-worker",
    coreURL: CDN_URLS.ffmpegCoreJs,
    wasmURL: CDN_URLS.ffmpegCoreWasm,
  });
  assert.deepEqual(revoked, ["blob:http://127.0.0.1:8888/mock-worker"]);

  const revokedOnError = [];
  await assert.rejects(
    loadFfmpegInstance({
      importFfmpeg: async () => ({
        FFmpeg: class {
          async load() {
            throw new Error("boom");
          }
        },
      }),
      createWorkerBlobUrl: () => "blob:http://127.0.0.1:8888/mock-fail",
      revokeBlobUrl: (url) => revokedOnError.push(url),
    }),
    /boom/,
  );
  assert.deepEqual(revokedOnError, ["blob:http://127.0.0.1:8888/mock-fail"]);
});

test("Encoders: encodeAnimationToVideo MP4 pads dimensions, cleans up temp files, and surfaces non-zero exit logs", async () => {
  const makeCanvas = createFakeCanvasFactory();
  const c0 = makeCanvas(13, 9);
  const c1 = makeCanvas(13, 9);

  const written = [];
  const deleted = [];
  let execArgs = null;
  const listeners = new Map();

  const res = await encodeAnimationToVideo([c0, c1], {
    format: "mp4",
    fps: 12,
    ffmpegLoader: async () => ({
      on: (ev, cb) => listeners.set(ev, cb),
      off: (ev, cb) => {
        if (listeners.get(ev) === cb) listeners.delete(ev);
      },
      writeFile: async (name, bytes) => {
        written.push({ name, byteLength: bytes.byteLength });
      },
      exec: async (args) => {
        execArgs = args;
        return 0;
      },
      readFile: async (name) => {
        assert.equal(name, "output.mp4");
        return new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]);
      },
      deleteFile: async (name) => {
        deleted.push(name);
      },
    }),
  });

  assert.equal(res.mimeType, "video/mp4");
  assert.equal(res.extension, "mp4");
  assert.equal(res.engineUsed, "ffmpeg-wasm");
  assert.deepEqual(
    written.map((w) => w.name),
    ["frame_0000.png", "frame_0001.png"],
  );
  assert.ok(written.every((w) => w.byteLength > 0));
  assert.deepEqual(execArgs, [
    "-framerate",
    "12",
    "-i",
    "frame_%04d.png",
    "-vf",
    "pad=ceil(iw/2)*2:ceil(ih/2)*2",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-crf",
    "19",
    "-movflags",
    "+faststart",
    "output.mp4",
  ]);
  assert.equal(res.hasAudio, false);
  assert.deepEqual(deleted, ["frame_0000.png", "frame_0001.png", "output.mp4"]);
  assert.equal(listeners.size, 0);

  // Quality, videoBitrateKbps, and audioTrack muxing / includeAudio=false
  const audioWritten = [];
  const audioDeleted = [];
  let audioExecArgs = null;
  const audioTrack = {
    name: "voice.webm",
    mimeType: "audio/webm",
    bytes: new Uint8Array([1, 2, 3, 4]),
  };
  const audioRes = await encodeAnimationToVideo([c0, c1], {
    format: "mp4",
    fps: 12,
    quality: 50,
    videoBitrateKbps: 2500,
    includeAudio: true,
    audioBitrateKbps: 192,
    audioTrack,
    ffmpegLoader: async () => ({
      writeFile: async (name, bytes) => {
        audioWritten.push({ name, byteLength: bytes.byteLength });
      },
      exec: async (args) => {
        audioExecArgs = args;
        return 0;
      },
      readFile: async () => new Uint8Array([0, 0, 0, 24]),
      deleteFile: async (name) => audioDeleted.push(name),
    }),
  });
  assert.equal(audioRes.hasAudio, true);
  assert.ok(audioWritten.some((w) => w.name === "audio_in.webm"));
  assert.deepEqual(audioExecArgs, [
    "-framerate",
    "12",
    "-i",
    "frame_%04d.png",
    "-i",
    "audio_in.webm",
    "-vf",
    "pad=ceil(iw/2)*2:ceil(ih/2)*2",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-crf",
    "26",
    "-b:v",
    "2500k",
    "-map",
    "0:v:0",
    "-map",
    "1:a:0?",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-shortest",
    "-movflags",
    "+faststart",
    "output.mp4",
  ]);
  assert.deepEqual(audioDeleted, [
    "frame_0000.png",
    "frame_0001.png",
    "audio_in.webm",
    "output.mp4",
  ]);

  let mutedExecArgs = null;
  const mutedRes = await encodeAnimationToVideo([c0], {
    format: "mp4",
    fps: 12,
    includeAudio: false,
    audioTrack,
    ffmpegLoader: async () => ({
      writeFile: async () => {},
      exec: async (args) => {
        mutedExecArgs = args;
        return 0;
      },
      readFile: async () => new Uint8Array([0, 0, 0, 24]),
      deleteFile: async () => {},
    }),
  });
  assert.equal(mutedRes.hasAudio, false);
  assert.ok(!mutedExecArgs.includes("-c:a"));
  assert.ok(!mutedExecArgs.includes("audio_in.webm"));

  const failDeleted = [];
  const failListeners = new Map();
  await assert.rejects(
    encodeAnimationToVideo([c0], {
      format: "mp4",
      fps: 12,
      ffmpegLoader: async () => ({
        on: (ev, cb) => failListeners.set(ev, cb),
        off: (ev, cb) => {
          if (failListeners.get(ev) === cb) failListeners.delete(ev);
        },
        writeFile: async () => {},
        exec: async () => {
          failListeners.get("log")?.({ message: "height not divisible by 2" });
          return 1;
        },
        readFile: async () => new Uint8Array(),
        deleteFile: async (name) => failDeleted.push(name),
      }),
    }),
    /FFmpeg failed with exit code 1.*height not divisible by 2/,
  );
  assert.deepEqual(failDeleted, ["frame_0000.png", "output.mp4"]);
  assert.equal(failListeners.size, 0);
});

test("Encoders: resolveOutputDimensions presets and quality/bitrate mapping", () => {
  assert.deepEqual(
    resolveOutputDimensions({
      srcWidth: 800,
      srcHeight: 600,
      resolutionPreset: "source",
    }),
    { width: 800, height: 600 },
  );
  assert.deepEqual(
    resolveOutputDimensions({
      srcWidth: 800,
      srcHeight: 600,
      resolutionPreset: "480p",
    }),
    { width: 640, height: 480 },
  );
  assert.deepEqual(
    resolveOutputDimensions({
      srcWidth: 800,
      srcHeight: 600,
      resolutionPreset: "720p",
    }),
    { width: 960, height: 720 },
  );
  assert.deepEqual(
    resolveOutputDimensions({
      srcWidth: 800,
      srcHeight: 600,
      resolutionPreset: "1080p",
    }),
    { width: 1440, height: 1080 },
  );
  assert.deepEqual(
    resolveOutputDimensions({
      srcWidth: 800,
      srcHeight: 600,
      resolutionPreset: "square-512",
    }),
    { width: 512, height: 384 },
  );
  assert.deepEqual(
    resolveOutputDimensions({
      srcWidth: 800,
      srcHeight: 600,
      resolutionPreset: "custom",
      outputWidth: 400,
      outputHeight: 0,
    }),
    { width: 400, height: 300 },
  );
  assert.deepEqual(
    resolveOutputDimensions({
      srcWidth: 801,
      srcHeight: 601,
      resolutionPreset: "source",
      ensureEven: true,
    }),
    { width: 802, height: 602 },
  );
  assert.deepEqual(
    resolveOutputDimensions({
      srcWidth: 1000,
      srcHeight: 500,
      resolutionPreset: "source",
      resizeMax: 400,
    }),
    { width: 400, height: 200 },
  );

  assert.ok(qualityToCrf(100, "mp4") < qualityToCrf(30, "mp4"));
  assert.ok(qualityToCrf(100, "webm") < qualityToCrf(30, "webm"));
  assert.ok(
    computeVideoBitsPerSecond({
      width: 1280,
      height: 720,
      fps: 24,
      quality: 95,
    }) >
      computeVideoBitsPerSecond({
        width: 640,
        height: 360,
        fps: 12,
        quality: 30,
      }),
  );
  assert.equal(computeVideoBitsPerSecond({ videoBitrateKbps: 2500 }), 2500000);
});

test("Encoders: APNG, canvasToPngUint8Array, Sprite Sheet, GIF, Video & helpers", async () => {
  const dom = installMockDom();
  try {
    assert.equal(qualityToCrf(100) < qualityToCrf(1), true);
    assert.ok(computeVideoBitsPerSecond(1280, 720, 30, 80) > 0);
    assert.equal(
      toExactArrayBuffer(new Uint8Array([1, 2, 3]).buffer).byteLength,
      3,
    );
    assert.deepEqual(
      resolveOutputDimensions({
        srcWidth: 100,
        srcHeight: 100,
        resolutionPreset: "custom",
        outputWidth: 200,
        outputHeight: 150,
      }),
      { width: 200, height: 150 },
    );
    assert.deepEqual(
      resolveOutputDimensions({
        srcWidth: 100,
        srcHeight: 100,
        resolutionPreset: "square-512",
      }),
      { width: 512, height: 512 },
    );
    assert.deepEqual(
      resolveOutputDimensions({
        srcWidth: 300,
        srcHeight: 150,
        resizeMax: 150,
        ensureEven: true,
      }),
      { width: 150, height: 76 },
    );

    const canvas = dom.document.createElement("canvas");
    canvas.width = 4;
    canvas.height = 4;
    const pngBytes = await canvasToPngUint8Array(canvas);
    assert.ok(pngBytes instanceof Uint8Array);
    assert.ok(pngBytes.length > 8);

    const apng = await encodeAnimationToApng([pngBytes, pngBytes], {
      delaysMs: [80, 80],
      loopCount: 0,
      onProgress: () => {},
    });
    assert.equal(apng.extension, "apng");
    const decodedApng = decodeApngFile(apng.bytes);
    assert.equal(decodedApng.frames.length, 2);

    // Sprite sheet with 2 frames
    const c1 = new FakeCanvasElement(8, 8);
    const c2 = new FakeCanvasElement(8, 8);
    const sheet = await encodeAnimationToSpriteSheet([c1, c2], {
      width: 8,
      height: 8,
      columns: 2,
      delaysMs: [80, 100],
      createCanvas: (w, h) => {
        const el = dom.document.createElement("canvas");
        el.width = w;
        el.height = h;
        return el;
      },
      onProgress: () => {},
    });
    assert.equal(sheet.extension, "png");
    assert.ok(sheet.atlas);

    // Native GIF via encodeAnimationToGif (2 frames, bayer + optimize)
    const rgba1 = new Uint8ClampedArray(4 * 4 * 4).fill(255);
    const rgba2 = new Uint8ClampedArray(4 * 4 * 4);
    rgba2.set([255, 0, 0, 255], 0);
    const gifRes = await encodeAnimationToGif(
      [
        { rgba: rgba1, delayMs: 80 },
        { rgba: rgba2, delayMs: 80 },
      ],
      {
        width: 4,
        height: 4,
        engine: "native",
        maxColors: 16,
        dither: "bayer",
        optimizeDelta: true,
        onProgress: () => {},
      },
    );
    assert.equal(gifRes.extension, "gif");

    // WebM via encodeAnimationToVideo with FakeMediaRecorder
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
            data: new Blob([new Uint8Array([1, 2, 3, 4])], {
              type: "video/webm",
            }),
          });
          this.onstop?.();
        }
      }
      globalThis.MediaRecorder = FakeMR;
      const vidRes = await encodeAnimationToVideo(
        [
          { canvas: c1, delayMs: 20 },
          { canvas: c2, delayMs: 20 },
        ],
        {
          format: "webm",
          width: 16,
          height: 16,
          fps: 24,
          quality: 80,
          onProgress: () => {},
        },
      );
      assert.equal(vidRes.extension, "webm");
    } finally {
      if (savedMR === undefined) delete globalThis.MediaRecorder;
      else globalThis.MediaRecorder = savedMR;
    }
  } finally {
    dom.cleanup();
  }
});

test("Encoders (video): all audio extensions, ArrayBuffer bytes, WebM+AudioContext, FFmpeg errors & logs", async () => {
  const dom = installMockDom();
  const savedMR = globalThis.MediaRecorder;
  const savedAC = globalThis.AudioContext;
  try {
    const c1 = new FakeCanvasElement(16, 16);
    const c2 = new FakeCanvasElement(16, 16);

    // Empty frames throws
    await assert.rejects(
      () => encodeAnimationToVideo([], { format: "mp4" }),
      /at least one frame|No frames/i,
    );

    // Fake FFmpeg loader exercising all audio extensions + logTail > 8 + non-zero exit + cleanup error
    for (const [mime, name] of [
      ["audio/mpeg", "a.mp3"],
      ["audio/ogg", "a.ogg"],
      ["audio/opus", "a.opus"],
      ["audio/aac", "a.aac"],
      ["audio/mp4", "a.m4a"],
      ["audio/webm", "a.webm"],
    ]) {
      let logCb = null;
      const fakeFfmpeg = {
        on(ev, cb) {
          if (ev === "log") logCb = cb;
        },
        off() {},
        async writeFile() {},
        async exec() {
          for (let i = 0; i < 10; i++) logCb?.({ message: `line ${i}` });
          return 0;
        },
        async readFile() {
          return new Uint8Array([1, 2, 3, 4]);
        },
        async deleteFile() {
          throw new Error("ignore cleanup");
        },
      };
      const res = await encodeAnimationToVideo(
        [
          { canvas: c1, delayMs: 50 },
          { canvas: c2, delayMs: 50 },
        ],
        {
          format: "mp4",
          width: 16,
          height: 16,
          fps: 20,
          audioTrack: { bytes: new ArrayBuffer(16), mimeType: mime, name },
          includeAudio: true,
          ffmpegLoader: async () => fakeFfmpeg,
          onProgress: () => {},
        },
      );
      assert.equal(res.extension, "mp4");
    }

    // FFmpeg webm output without audio + non-zero exit without logs
    const failFfmpeg = {
      on() {},
      off() {},
      async writeFile() {},
      async exec() {
        return 2;
      },
      async deleteFile() {},
    };
    await assert.rejects(
      () =>
        encodeAnimationToVideo([{ canvas: c1, delayMs: 50 }], {
          format: "mp4",
          width: 16,
          height: 16,
          ffmpegLoader: async () => failFfmpeg,
        }),
      /FFmpeg failed with exit code 2/,
    );

    // WebM with AudioContext audio muxing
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
          data: new Blob([new Uint8Array([9, 8, 7])], { type: "video/webm" }),
        });
        this.onstop?.();
      }
    }
    class FakeAudioContext {
      async decodeAudioData() {
        return { duration: 0.2 };
      }
      createBufferSource() {
        return { buffer: null, connect() {}, start() {}, stop() {} };
      }
      createMediaStreamDestination() {
        return { stream: { getAudioTracks: () => [{ stop() {} }] } };
      }
      async close() {}
    }
    globalThis.MediaRecorder = FakeMR;
    globalThis.AudioContext = FakeAudioContext;
    const webmWithAudio = await encodeAnimationToVideo(
      [
        { canvas: c1, delayMs: 20 },
        { canvas: c2, delayMs: 20 },
      ],
      {
        format: "webm",
        width: 16,
        height: 16,
        fps: 24,
        includeAudio: true,
        audioTrack: {
          bytes: new Uint8Array([1, 2, 3, 4]),
          mimeType: "audio/webm",
          name: "a.webm",
        },
        onProgress: () => {},
      },
    );
    assert.equal(webmWithAudio.extension, "webm");
  } finally {
    if (savedMR === undefined) delete globalThis.MediaRecorder;
    else globalThis.MediaRecorder = savedMR;
    if (savedAC === undefined) delete globalThis.AudioContext;
    else globalThis.AudioContext = savedAC;
    dom.cleanup();
  }
});

test("Encoders: rejects empty SpriteSheet and supports gifski encode() object result", async () => {
  const solid = new Uint8ClampedArray(4 * 4 * 4).fill(255);
  await assert.rejects(
    () => encodeAnimationToSpriteSheet([]),
    /at least one|No frames/i,
  );
  const gRes = await encodeAnimationToGif([{ rgba: solid, delayMs: 80 }], {
    width: 4,
    height: 4,
    engine: "gifski",
    gifskiLoader: async () => ({
      encode: async () => new Uint8Array([71, 73, 70]),
    }),
    gifsicleLossy: 20,
    gifsicleLoader: async () => async () => [
      new Blob([new Uint8Array([71, 73, 70])]),
    ],
  });
  assert.equal(gRes.extension, "gif");
});

test("Encoders: handles gifsicle output buffer variants, SpriteSheet defaults, and missing 2D context error", async () => {
  const dom = installMockDom();
  try {
    await assert.rejects(
      () => encodeAnimationToGif([]),
      /at least one|No frames/i,
    );
    const px = new Uint8ClampedArray(4 * 4 * 4).fill(255);
    for (const outEntry of [
      new Uint8Array([71, 73, 70, 56, 57, 97]),
      new Uint8Array([71, 73, 70, 56, 57, 97]).buffer,
      { data: new Uint8Array([71, 73, 70, 56, 57, 97]) },
    ]) {
      const r = await encodeAnimationToGif([{ rgba: px }], {
        width: 4,
        height: 4,
        gifsicleLossy: 10,
        resizeMax: 4,
        gifsicleLoader: async () => async () => [outEntry],
        onProgress: () => {},
      });
      assert.equal(r.extension, "gif");
    }

    // 2. encodeAnimationToSpriteSheet default width/height & null ctx error
    const fc = new FakeCanvasElement(8, 8);
    await encodeAnimationToSpriteSheet([fc], {
      createCanvas: (w, h) => {
        const c = dom.document.createElement("canvas");
        c.width = w;
        c.height = h;
        return c;
      },
    });
    await assert.rejects(
      () =>
        encodeAnimationToSpriteSheet([fc], {
          createCanvas: () => ({ width: 8, height: 8, getContext: () => null }),
        }),
      /2D|context/i,
    );
  } finally {
    dom.cleanup();
  }
});
