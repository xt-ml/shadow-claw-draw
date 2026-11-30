/**
 * .agents/scripts/shadow-claw-draw-encoders/cdn-urls.js
 */

/**
 * Canonical CDN endpoints for optional heavy codecs (`gifski`, `gifsicle`, `ffmpeg`).
 * @type {{
 *   gifskiSingle: string,
 *   gifskiMulti: string,
 *   gifsicle: string,
 *   ffmpeg: string,
 *   ffmpegWorker: string,
 *   ffmpegCoreJs: string,
 *   ffmpegCoreWasm: string,
 * }}
 */
export const CDN_URLS = {
  gifskiSingle: "https://cdn.jsdelivr.net/npm/gifski-wasm@2.2.0/dist/encode.js",
  gifskiMulti:
    "https://cdn.jsdelivr.net/npm/gifski-wasm@2.2.0/dist/encode-multi-thread.js",
  gifsicle:
    "https://cdn.jsdelivr.net/npm/gifsicle-wasm-browser@1.5.19/dist/gifsicle.min.js",
  ffmpeg:
    "https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm/index.js",
  ffmpegWorker:
    "https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm/worker.js",
  ffmpegCoreJs:
    "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm/ffmpeg-core.js",
  ffmpegCoreWasm:
    "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm/ffmpeg-core.wasm",
};
