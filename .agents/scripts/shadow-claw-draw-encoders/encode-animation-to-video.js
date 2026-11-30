/**
 * .agents/scripts/shadow-claw-draw-encoders/encode-animation-to-video.js
 */

/**
 * @import {
 *   AnimationAudioTrack,
 *   CanvasFactory,
 *   CanvasLike,
 *   DrawGlobalThis,
 *   EncodeAnimationResult,
 *   EncodeProgressCallback,
 *   FfmpegInstanceLike,
 * } from "../types.js"
 */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { selectRecorderMimeType } from "../shadow-claw-draw-capture/select-recorder-mime-type.js";
import { loadFfmpegInstance } from "./load-ffmpeg-instance.js";
import { canvasToPngUint8Array } from "./canvas-to-png-uint8-array.js";
import { qualityToCrf } from "./quality-to-crf.js";
import { computeVideoBitsPerSecond } from "./compute-video-bits-per-second.js";

/** @type {Promise<FfmpegInstanceLike> | null} */
let cachedFfmpegPromise = null;
/**
 * Returns the cached `@ffmpeg/ffmpeg` loader promise, clearing on rejection so retries succeed.
 * @returns {Promise<FfmpegInstanceLike>}
 */
function defaultFfmpegLoader() {
  if (!cachedFfmpegPromise) {
    cachedFfmpegPromise = loadFfmpegInstance().catch((err) => {
      cachedFfmpegPromise = null;
      throw err;
    });
  }
  return cachedFfmpegPromise;
}

/**
 * Infers an audio file extension for FFmpeg temporary input filenames.
 * @param {AnimationAudioTrack | null | undefined} audioTrack
 * @returns {string}
 */
function inferAudioExtension(audioTrack) {
  const mime = String(audioTrack?.mimeType || "").toLowerCase();
  const name = String(audioTrack?.name || "").toLowerCase();
  if (mime.includes("wav") || name.endsWith(".wav")) return ".wav";
  if (mime.includes("mpeg") || mime.includes("mp3") || name.endsWith(".mp3")) {
    return ".mp3";
  }
  if (mime.includes("ogg") || name.endsWith(".ogg")) return ".ogg";
  if (mime.includes("opus") || name.endsWith(".opus")) return ".opus";
  if (mime.includes("aac") || name.endsWith(".aac")) return ".aac";
  if (mime.includes("mp4") || name.endsWith(".m4a") || name.endsWith(".mp4")) {
    return ".m4a";
  }
  return ".webm";
}

/**
 * Normalizes audio bytes from `Uint8Array`, `ArrayBuffer`, or `ArrayBufferView` into `Uint8Array`.
 * @param {Uint8Array | ArrayBuffer | ArrayBufferView | null | undefined} bytes
 * @returns {Uint8Array}
 */
function toAudioUint8Array(bytes) {
  if (bytes instanceof Uint8Array) return bytes;
  if (bytes instanceof ArrayBuffer) return new Uint8Array(bytes);
  if (bytes?.buffer instanceof ArrayBuffer) {
    return new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  return new Uint8Array(0);
}

/**
 * Encodes rendered animation frame canvases into WebM (`MediaRecorder` or FFmpeg) or MP4 (`FFmpeg`).
 * @param {CanvasLike[]} canvases
 * @param {{
 *   format?: "webm" | "mp4" | string,
 *   delaysMs?: number[],
 *   fps?: number,
 *   width?: number,
 *   height?: number,
 *   quality?: number,
 *   videoBitrateKbps?: number,
 *   includeAudio?: boolean,
 *   audioTrack?: AnimationAudioTrack | null,
 *   audioBitrateKbps?: number,
 *   canvasFactory?: CanvasFactory,
 *   ffmpegLoader?: () => Promise<FfmpegInstanceLike>,
 *   audioContextFactory?: typeof AudioContext,
 *   onProgress?: EncodeProgressCallback,
 * }} [options]
 * @returns {Promise<EncodeAnimationResult>}
 */
export async function encodeAnimationToVideo(
  canvases,
  {
    format = "webm",
    delaysMs = [],
    fps = 12,
    width,
    height,
    quality = 85,
    videoBitrateKbps = 0,
    includeAudio = true,
    audioTrack = null,
    audioBitrateKbps = 128,
    canvasFactory,
    ffmpegLoader,
    audioContextFactory,
    onProgress,
  } = {},
) {
  if (!Array.isArray(canvases) || canvases.length === 0) {
    throw new Error("encodeAnimationToVideo requires at least one frame.");
  }

  const fw = width || canvases[0].width;
  const fh = height || canvases[0].height;
  const safeAudioKbps = clamp(Math.round(audioBitrateKbps ?? 128), 32, 320);
  const rawAudioBytes = toAudioUint8Array(audioTrack?.bytes);
  const hasValidAudio = Boolean(includeAudio && rawAudioBytes.byteLength > 0);

  if (
    format === "webm" &&
    !ffmpegLoader &&
    typeof MediaRecorder !== "undefined"
  ) {
    /** @type {CanvasFactory} */
    const makeCanvas =
      canvasFactory ||
      ((w, h) => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        return /** @type {CanvasLike} */ (/** @type {unknown} */ (c));
      });
    const stage = makeCanvas(fw, fh);
    if (typeof stage.captureStream === "function") {
      const videoStream = stage.captureStream(fps);
      let combinedStream = videoStream;
      /** @type {AudioContext | null} */
      let audioCtx = null;
      /** @type {AudioBufferSourceNode | null} */
      let audioSource = null;
      let audioAttached = false;

      if (hasValidAudio) {
        const globals = /** @type {DrawGlobalThis | undefined} */ (
          typeof globalThis !== "undefined" ? globalThis : undefined
        );
        const AudioCtx =
          audioContextFactory ||
          globals?.AudioContext ||
          globals?.webkitAudioContext;
        if (AudioCtx && typeof MediaStream !== "undefined") {
          try {
            audioCtx = new AudioCtx();
            const copy = new Uint8Array(rawAudioBytes.byteLength);
            copy.set(rawAudioBytes);
            const decoded = await audioCtx.decodeAudioData(copy.buffer);
            const dest = audioCtx.createMediaStreamDestination();
            audioSource = audioCtx.createBufferSource();
            audioSource.buffer = decoded;
            audioSource.connect(dest);
            combinedStream = new MediaStream([
              ...videoStream.getVideoTracks(),
              ...dest.stream.getAudioTracks(),
            ]);
            audioAttached = true;
          } catch (_) {
            try {
              await audioCtx?.close?.();
            } catch (_) {}
            audioCtx = null;
            audioSource = null;
          }
        }
      }

      const mimeType = selectRecorderMimeType({
        hasVideo: true,
        hasAudio: audioAttached,
      });
      const videoBitsPerSecond = computeVideoBitsPerSecond({
        width: fw,
        height: fh,
        fps,
        quality,
        videoBitrateKbps,
      });
      const recOpts = {
        mimeType,
        videoBitsPerSecond,
        ...(audioAttached ? { audioBitsPerSecond: safeAudioKbps * 1000 } : {}),
      };
      const recorder = new MediaRecorder(combinedStream, recOpts);
      /** @type {Blob[]} */
      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      /** @type {Promise<Blob>} */
      const done = new Promise((resolve) => {
        recorder.onstop = () =>
          resolve(new Blob(chunks, { type: "video/webm" }));
      });
      const ctx = stage.getContext("2d");
      if (!ctx) {
        throw new Error("2D context unavailable for WebM MediaRecorder stage.");
      }

      try {
        recorder.start();
        if (audioSource) {
          audioSource.start(0);
        }
        for (let i = 0; i < canvases.length; i++) {
          ctx.clearRect(0, 0, fw, fh);
          ctx.drawImage(
            /** @type {CanvasImageSource} */ (canvases[i]),
            0,
            0,
            fw,
            fh,
          );
          onProgress?.((i + 1) / canvases.length, "Recording WebM");
          await new Promise((r) =>
            setTimeout(r, Math.max(20, delaysMs[i] ?? Math.round(1000 / fps))),
          );
        }
        if (audioSource) {
          try {
            audioSource.stop();
          } catch (_) {}
        }
        recorder.stop();
        const blob = await done;
        return {
          bytes: new Uint8Array(await blob.arrayBuffer()),
          mimeType: "video/webm",
          extension: "webm",
          engineUsed: "native-mediarecorder",
          hasAudio: audioAttached,
          width: fw,
          height: fh,
        };
      } finally {
        if (audioCtx) {
          try {
            await audioCtx.close();
          } catch (_) {}
        }
      }
    }
  }

  onProgress?.(0.1, "Loading FFmpeg WASM...");
  const ffmpeg = await (ffmpegLoader || defaultFfmpegLoader)();
  const outFile = format === "mp4" ? "output.mp4" : "output.webm";
  /** @type {string[]} */
  const writtenFiles = [];
  /** @type {string[]} */
  const logTail = [];
  /**
   * @param {{ message?: string }} [evt]
   * @returns {void}
   */
  const onLog = ({ message } = {}) => {
    if (message) {
      logTail.push(String(message));
      if (logTail.length > 8) logTail.shift();
    }
  };
  if (typeof ffmpeg.on === "function") {
    ffmpeg.on("log", onLog);
  }

  try {
    for (let i = 0; i < canvases.length; i++) {
      const pngBytes = await canvasToPngUint8Array(canvases[i]);
      const fname = `frame_${String(i).padStart(4, "0")}.png`;
      await ffmpeg.writeFile(fname, pngBytes);
      writtenFiles.push(fname);
      onProgress?.(
        0.1 + 0.4 * ((i + 1) / canvases.length),
        "Preparing video frames...",
      );
    }

    let audioFile = null;
    if (hasValidAudio) {
      audioFile = `audio_in${inferAudioExtension(audioTrack)}`;
      await ffmpeg.writeFile(audioFile, rawAudioBytes);
      writtenFiles.push(audioFile);
    }

    const crf = qualityToCrf(quality, format);
    const webmBitrateKbps =
      Number(videoBitrateKbps) > 0
        ? Math.round(Number(videoBitrateKbps))
        : Math.round(
            computeVideoBitsPerSecond({
              width: fw,
              height: fh,
              fps,
              quality,
            }) / 1000,
          );

    const args =
      format === "mp4"
        ? [
            "-framerate",
            String(fps),
            "-i",
            "frame_%04d.png",
            ...(audioFile ? ["-i", audioFile] : []),
            "-vf",
            "pad=ceil(iw/2)*2:ceil(ih/2)*2",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-crf",
            String(crf),
            ...(Number(videoBitrateKbps) > 0
              ? ["-b:v", `${Math.round(Number(videoBitrateKbps))}k`]
              : []),
            ...(audioFile
              ? [
                  "-map",
                  "0:v:0",
                  "-map",
                  "1:a:0?",
                  "-c:a",
                  "aac",
                  "-b:a",
                  `${safeAudioKbps}k`,
                  "-shortest",
                ]
              : []),
            "-movflags",
            "+faststart",
            outFile,
          ]
        : [
            "-framerate",
            String(fps),
            "-i",
            "frame_%04d.png",
            ...(audioFile ? ["-i", audioFile] : []),
            "-c:v",
            "libvpx",
            "-crf",
            String(crf),
            "-b:v",
            `${webmBitrateKbps}k`,
            ...(audioFile
              ? [
                  "-map",
                  "0:v:0",
                  "-map",
                  "1:a:0?",
                  "-c:a",
                  "libopus",
                  "-b:a",
                  `${safeAudioKbps}k`,
                  "-shortest",
                ]
              : []),
            outFile,
          ];

    onProgress?.(0.65, `Encoding ${format.toUpperCase()}...`);
    const exitCode = await ffmpeg.exec(args);
    if (typeof exitCode === "number" && exitCode !== 0) {
      throw new Error(
        `FFmpeg failed with exit code ${exitCode}${logTail.length ? `: ${logTail.slice(-4).join(" | ")}` : ""}`,
      );
    }
    const data = await ffmpeg.readFile(outFile);
    onProgress?.(1, "Complete");
    return {
      bytes: data instanceof Uint8Array ? data : new Uint8Array(data),
      mimeType: format === "mp4" ? "video/mp4" : "video/webm",
      extension: format === "mp4" ? "mp4" : "webm",
      engineUsed: "ffmpeg-wasm",
      hasAudio: Boolean(audioFile),
      width: fw,
      height: fh,
    };
  } finally {
    ffmpeg.off?.("log", onLog);
    if (typeof ffmpeg.deleteFile === "function") {
      for (const f of [...writtenFiles, outFile]) {
        try {
          await ffmpeg.deleteFile(f);
        } catch (_) {}
      }
    }
  }
}
