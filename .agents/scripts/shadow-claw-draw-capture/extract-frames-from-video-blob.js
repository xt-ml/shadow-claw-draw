/**
 * .agents/scripts/shadow-claw-draw-capture/extract-frames-from-video-blob.js
 */

/** @import { ExtractVideoFramesOptions } from "../types.js" */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";

/**
 * Extract RGBA frames from any browser-playable Video Blob using HTMLVideoElement + Canvas 2D.
 * Zero WASM / zero CDN required.
 * @param {Blob} blob
 * @param {ExtractVideoFramesOptions} [options]
 * @returns {Promise<{ width: number, height: number, frames: Array<{ rgba: Uint8ClampedArray, delayMs: number }> }>}
 */
export async function extractFramesFromVideoBlob(
  blob,
  {
    fps = 12,
    startSec = 0,
    endSec = null,
    maxWidth = 512,
    maxFrames = 120,
    onProgress,
  } = {},
) {
  if (typeof document === "undefined" || !blob) {
    throw new Error(
      "Video frame extraction requires a browser DOM and video Blob.",
    );
  }

  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  const url = URL.createObjectURL(blob);
  video.src = url;

  try {
    await new Promise((resolve, reject) => {
      video.onloadedmetadata = resolve;
      video.onerror = () =>
        reject(new Error("Failed to decode video metadata."));
    });

    // Workaround for MediaRecorder WebM files reporting Infinity duration
    if (!Number.isFinite(video.duration) || video.duration <= 0) {
      video.currentTime = 1e6;
      await new Promise((r) => {
        video.onseeked = r;
      });
    }

    const totalDuration =
      Number.isFinite(video.duration) && video.duration > 0
        ? video.duration
        : 5;
    const s0 = clamp(Number(startSec) || 0, 0, totalDuration);
    const s1 =
      endSec !== null && Number.isFinite(Number(endSec))
        ? clamp(Number(endSec), s0 + 0.05, totalDuration)
        : totalDuration;

    const srcW = video.videoWidth || 512;
    const srcH = video.videoHeight || 512;
    const scale = maxWidth > 0 && srcW > maxWidth ? maxWidth / srcW : 1;
    const outW = Math.max(16, Math.round(srcW * scale));
    const outH = Math.max(16, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("2D canvas context unavailable for video frame capture.");
    }

    const safeFps = clamp(Number(fps) || 12, 1, 30);
    const step = 1 / safeFps;
    const delayMs = Math.max(20, Math.round(1000 / safeFps));
    /** @type {Array<{ rgba: Uint8ClampedArray, delayMs: number }>} */
    const frames = [];

    for (
      let t = s0, count = 0;
      t <= s1 + 1e-4 && count < maxFrames;
      t += step, count++
    ) {
      video.currentTime = Math.min(t, totalDuration);
      await new Promise((resolve) => {
        video.onseeked = resolve;
      });
      ctx.clearRect(0, 0, outW, outH);
      ctx.drawImage(video, 0, 0, outW, outH);
      const imgData = ctx.getImageData(0, 0, outW, outH);
      frames.push({
        rgba: new Uint8ClampedArray(imgData.data),
        delayMs,
      });
      onProgress?.(Math.min(1, (t - s0) / Math.max(0.05, s1 - s0)));
    }

    return { width: outW, height: outH, frames };
  } finally {
    URL.revokeObjectURL(url);
  }
}
