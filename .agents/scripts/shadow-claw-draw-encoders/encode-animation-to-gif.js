/**
 * .agents/scripts/shadow-claw-draw-encoders/encode-animation-to-gif.js
 */

/**
 * @import {
 *   DitherMode,
 *   EncodeAnimationResult,
 *   EncodeProgressCallback,
 *   GifEncodeOptions,
 *   GifFrameInput,
 * } from "../types.js"
 */

/**
 * @typedef {Uint8Array | ArrayBuffer | { arrayBuffer?: () => Promise<ArrayBuffer>, data?: Uint8Array | ArrayBuffer, file?: Uint8Array | ArrayBuffer | { arrayBuffer?: () => Promise<ArrayBuffer> } }} GifsicleOutputEntry
 */

/**
 * @typedef {(opts: Record<string, any>) => Promise<Uint8Array | ArrayBuffer>} GifskiEncodeFn
 */

/**
 * @typedef {(opts: { input: Array<{ file: ArrayBuffer, name: string }>, command: string[] }) => Promise<GifsicleOutputEntry[]>} GifsicleRunFn
 */

import { encodeGif } from "../shadow-claw-draw-gif-codec/encode-gif.js";
import { CDN_URLS } from "./cdn-urls.js";
import { toExactArrayBuffer } from "./to-exact-array-buffer.js";

/**
 * Encodes a GIF payload in a background Web Worker when supported, or falls back synchronously.
 * @param {GifEncodeOptions} payload
 * @param {EncodeProgressCallback} [onProgress]
 * @returns {Promise<Uint8Array>}
 */
function runNativeGifWorker(payload, onProgress) {
  return new Promise((resolve, reject) => {
    if (typeof Worker === "undefined") {
      try {
        resolve(encodeGif({ ...payload, onProgress }));
      } catch (err) {
        reject(err);
      }
      return;
    }

    /** @type {Worker} */
    let worker;
    try {
      worker = new Worker(
        new URL("../shadow-claw-draw-gif-worker.js", import.meta.url),
        {
          type: "module",
        },
      );
    } catch (_) {
      try {
        resolve(encodeGif({ ...payload, onProgress }));
      } catch (err) {
        reject(err);
      }
      return;
    }

    const reqId = `gif_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    worker.onmessage = (e) => {
      const msg = e.data;
      if (!msg || msg.id !== reqId) return;
      if (msg.type === "progress") {
        onProgress?.(msg.ratio, "Encoding GIF89a");
      } else if (msg.type === "done") {
        worker.terminate();
        resolve(msg.bytes);
      } else if (msg.type === "error") {
        worker.terminate();
        reject(new Error(msg.error || "GIF worker failed."));
      }
    };
    worker.onerror = (err) => {
      worker.terminate();
      reject(new Error(err?.message || "GIF worker error."));
    };
    worker.postMessage({ id: reqId, action: "encode", payload });
  });
}

/**
 * Lazy-loads the `gifski-wasm` encoder function from jsDelivr CDN.
 * @returns {Promise<GifskiEncodeFn>}
 */
async function defaultGifskiLoader() {
  const url = globalThis.crossOriginIsolated
    ? CDN_URLS.gifskiMulti
    : CDN_URLS.gifskiSingle;
  const mod = await import(/* @vite-ignore */ url);
  return mod.default || mod.encode;
}

/**
 * Lazy-loads `gifsicle-wasm-browser` and returns its `run` executor.
 * @returns {Promise<GifsicleRunFn>}
 */
async function defaultGifsicleLoader() {
  const mod = await import(/* @vite-ignore */ CDN_URLS.gifsicle);
  const g = mod.default || mod.gifsicle || mod;
  return (opts) => g.run(opts);
}

/**
 * Encodes full-canvas RGBA animation frames to GIF89a (native worker or Gifski + optional Gifsicle).
 * @param {GifFrameInput[]} rgbaFrames
 * @param {{
 *   width?: number,
 *   height?: number,
 *   loopCount?: number,
 *   colors?: number,
 *   dither?: DitherMode,
 *   optimizeDelta?: boolean,
 *   gifEngine?: "native" | "gifski" | "gifsicle",
 *   quality?: number,
 *   gifsicleLossy?: number,
 *   resizeMax?: number,
 *   onProgress?: EncodeProgressCallback,
 *   gifskiLoader?: () => Promise<GifskiEncodeFn>,
 *   gifsicleLoader?: () => Promise<GifsicleRunFn>,
 * }} options
 * @returns {Promise<EncodeAnimationResult>}
 */
export async function encodeAnimationToGif(
  rgbaFrames,
  {
    width = 0,
    height = 0,
    loopCount = 0,
    colors = 200,
    dither = "bayer",
    optimizeDelta = true,
    gifEngine = "native",
    quality = 85,
    gifsicleLossy = 0,
    resizeMax = 0,
    onProgress,
    gifskiLoader,
    gifsicleLoader,
  } = {},
) {
  if (!Array.isArray(rgbaFrames) || rgbaFrames.length === 0) {
    throw new Error("encodeAnimationToGif requires at least one frame.");
  }

  /** @type {Uint8Array} */
  let bytes = new Uint8Array(0);
  let engineUsed = "native";

  if (gifEngine === "gifski") {
    onProgress?.(0.1, "Loading Gifski WASM...");
    const encodeGifski = await (gifskiLoader || defaultGifskiLoader)();
    onProgress?.(0.35, "Encoding with Gifski...");
    const frameDurations = rgbaFrames.map((f) =>
      Math.max(20, Math.round(f.delayMs ?? 83)),
    );
    const rawFrames = rgbaFrames.map((f) => new Uint8Array(f.rgba));
    /** @type {Record<string, any>} */
    const opts = {
      frames: rawFrames,
      width,
      height,
      frameDurations,
      quality,
      repeat: loopCount === 0 ? 0 : loopCount,
    };
    if (resizeMax > 0 && Math.max(width, height) > resizeMax) {
      const scale = resizeMax / Math.max(width, height);
      opts.resizeWidth = Math.max(2, Math.round(width * scale));
      opts.resizeHeight = Math.max(2, Math.round(height * scale));
    }
    const buf = await encodeGifski(opts);
    bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    engineUsed = "gifski";
  } else {
    onProgress?.(0.05, "Quantizing & compressing GIF89a...");
    bytes = await runNativeGifWorker(
      {
        width,
        height,
        frames: rgbaFrames,
        loopCount,
        maxColors: colors,
        dither,
        optimizeDelta,
      },
      onProgress,
    );
  }

  if (
    gifsicleLossy > 0 ||
    (gifEngine === "native" &&
      resizeMax > 0 &&
      Math.max(width, height) > resizeMax)
  ) {
    onProgress?.(0.8, "Optimizing with Gifsicle...");
    const runGifsicle = await (gifsicleLoader || defaultGifsicleLoader)();
    const args = ["-O3", "--colors", String(colors)];
    if (gifsicleLossy > 0) args.push(`--lossy=${Math.round(gifsicleLossy)}`);
    if (resizeMax > 0) {
      args.push(
        "--resize-touch",
        `${resizeMax}x${resizeMax}`,
        "--resize-method",
        "lanczos3",
      );
    }
    args.push("in.gif", "-o", "/out/out.gif");
    const outFiles = await runGifsicle({
      input: [{ file: toExactArrayBuffer(bytes), name: "in.gif" }],
      command: [args.join(" ")],
    });
    const outEntry = outFiles?.[0];
    if (!outEntry) {
      throw new Error("Gifsicle optimization failed to produce an output GIF.");
    }
    if (outEntry instanceof Uint8Array) {
      bytes = outEntry;
    } else if (outEntry instanceof ArrayBuffer) {
      bytes = new Uint8Array(outEntry);
    } else if (
      "arrayBuffer" in outEntry &&
      typeof outEntry.arrayBuffer === "function"
    ) {
      bytes = new Uint8Array(await outEntry.arrayBuffer());
    } else if ("data" in outEntry && outEntry.data instanceof Uint8Array) {
      bytes = outEntry.data;
    } else if ("data" in outEntry && outEntry.data instanceof ArrayBuffer) {
      bytes = new Uint8Array(outEntry.data);
    } else if ("file" in outEntry && outEntry.file instanceof Uint8Array) {
      bytes = outEntry.file;
    } else if ("file" in outEntry && outEntry.file instanceof ArrayBuffer) {
      bytes = new Uint8Array(outEntry.file);
    } else if (
      "file" in outEntry &&
      outEntry.file &&
      "arrayBuffer" in outEntry.file &&
      typeof outEntry.file.arrayBuffer === "function"
    ) {
      bytes = new Uint8Array(await outEntry.file.arrayBuffer());
    }
    engineUsed = `${engineUsed}+gifsicle`;
  }

  onProgress?.(1, "Complete");
  return {
    bytes,
    mimeType: "image/gif",
    extension: "gif",
    engineUsed,
  };
}
