/**
 * .agents/scripts/shadow-claw-draw-encoders/load-ffmpeg-instance.js
 */

/** @import { FfmpegInstanceLike } from "../types.js" */

import { CDN_URLS } from "./cdn-urls.js";
import { createModuleWorkerBlobUrl } from "./create-module-worker-blob-url.js";

/**
 * Dynamically loads `@ffmpeg/ffmpeg` and initializes WASM via a module worker blob shim.
 * @param {{
 *   urls?: typeof CDN_URLS,
 *   importFfmpeg?: (url: string) => Promise<{ FFmpeg: new () => FfmpegInstanceLike }>,
 *   createWorkerBlobUrl?: (workerUrl: string) => string,
 *   revokeBlobUrl?: (url: string) => void,
 * }} [options]
 * @returns {Promise<FfmpegInstanceLike>}
 */
export async function loadFfmpegInstance({
  urls = CDN_URLS,
  importFfmpeg = (url) => import(/* @vite-ignore */ url),
  createWorkerBlobUrl = createModuleWorkerBlobUrl,
  revokeBlobUrl = (url) => {
    try {
      URL.revokeObjectURL(url);
    } catch (_) {}
  },
} = {}) {
  const { FFmpeg } = await importFfmpeg(urls.ffmpeg);
  const ffmpeg = new FFmpeg();
  const classWorkerURL = createWorkerBlobUrl(urls.ffmpegWorker);
  try {
    await ffmpeg.load({
      classWorkerURL,
      coreURL: urls.ffmpegCoreJs,
      wasmURL: urls.ffmpegCoreWasm,
    });
  } finally {
    revokeBlobUrl(classWorkerURL);
  }
  return ffmpeg;
}
