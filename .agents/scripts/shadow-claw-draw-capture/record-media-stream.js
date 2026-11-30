/**
 * .agents/scripts/shadow-claw-draw-capture/record-media-stream.js
 */

/** @import {
 *   CaptureRecordController,
 *   CaptureRecordOptions,
 *   CaptureRecordResult,
 *   ManagedMediaStream,
 *   MediaStreamLike,
 * } from "../types.js" */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { selectRecorderMimeType } from "./select-recorder-mime-type.js";

/**
 * Record a MediaStream with GIFWorks-style countdown ("Ready / Set / Go") and auto-stop timer.
 * Returns { stop, cancel, promise } where promise resolves to { blob, durationMs, hasVideo, hasAudio, mimeType }.
 * @param {MediaStream | MediaStreamLike | ManagedMediaStream} stream
 * @param {CaptureRecordOptions} [options]
 * @returns {CaptureRecordController}
 */
export function recordMediaStream(
  stream,
  {
    startDelaySec = 3,
    timerSec = 5,
    videoBitsPerSecond,
    audioBitsPerSecond,
    onCountdown,
    onTick,
    onStateChange,
  } = {},
) {
  if (!stream || typeof MediaRecorder === "undefined") {
    throw new Error("MediaRecorder is unavailable for stream capture.");
  }

  const delaySec = clamp(Math.round(startDelaySec), 0, 30);
  const limitSec = clamp(Math.round(timerSec), 0, 30);
  const hasVideo = (stream.getVideoTracks?.() || []).length > 0;
  const hasAudio = (stream.getAudioTracks?.() || []).length > 0;

  let cancelled = false;
  /** @type {MediaRecorder | null} */
  let recorder = null;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let delayTimerId;
  /** @type {ReturnType<typeof setInterval> | undefined} */
  let tickTimerId;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let stopTimerId;
  let startedAt = 0;
  /** @type {Blob[]} */
  const chunks = [];

  const cleanupTimers = () => {
    clearTimeout(delayTimerId);
    clearInterval(tickTimerId);
    clearTimeout(stopTimerId);
  };

  /** @type {(value: CaptureRecordResult) => void} */
  let resolvePromise;
  /** @type {(reason?: unknown) => void} */
  let rejectPromise;
  /** @type {Promise<CaptureRecordResult>} */
  const promise = new Promise((resolve, reject) => {
    resolvePromise = resolve;
    rejectPromise = reject;
  });

  const stop = () => {
    cleanupTimers();
    if (recorder && recorder.state === "recording") {
      try {
        recorder.stop();
      } catch (err) {
        rejectPromise(err);
      }
    } else if (!cancelled) {
      cancelled = true;
      onStateChange?.("idle");
      resolvePromise({
        blob: null,
        durationMs: 0,
        hasVideo,
        hasAudio,
        mimeType: "",
      });
    }
  };

  const cancel = () => {
    cancelled = true;
    cleanupTimers();
    if (recorder && recorder.state === "recording") {
      try {
        recorder.stop();
      } catch (_) {}
    }
    onStateChange?.("idle");
    resolvePromise({
      blob: null,
      durationMs: 0,
      hasVideo,
      hasAudio,
      mimeType: "",
    });
  };

  const beginRecording = () => {
    if (cancelled) return;
    const mimeType = selectRecorderMimeType({ hasVideo, hasAudio });
    /** @type {MediaRecorderOptions} */
    const recOpts = { mimeType };
    if (hasVideo && Number(videoBitsPerSecond) > 0) {
      recOpts.videoBitsPerSecond = Math.round(Number(videoBitsPerSecond));
    }
    if (hasAudio && Number(audioBitsPerSecond) > 0) {
      recOpts.audioBitsPerSecond = Math.round(Number(audioBitsPerSecond));
    }

    recorder = new MediaRecorder(/** @type {MediaStream} */ (stream), recOpts);
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      cleanupTimers();
      if (cancelled) return;
      const durationMs = Math.max(0, Date.now() - startedAt);
      const baseType = mimeType.split(";")[0];
      const blob = new Blob(chunks, { type: baseType });
      onStateChange?.("recorded");
      resolvePromise({
        blob,
        durationMs,
        hasVideo,
        hasAudio,
        mimeType: baseType,
      });
    };
    recorder.onerror = (e) => {
      cleanupTimers();
      onStateChange?.("error");
      rejectPromise(e?.error || new Error("MediaRecorder error"));
    };

    startedAt = Date.now();
    onStateChange?.("recording");
    recorder.start(500);

    if (limitSec > 0) {
      let remaining = limitSec;
      onTick?.(remaining);
      tickTimerId = setInterval(() => {
        remaining = Math.max(0, remaining - 1);
        onTick?.(remaining);
      }, 1000);
      stopTimerId = setTimeout(() => {
        stop();
      }, limitSec * 1000);
    }
  };

  if (delaySec > 0) {
    onStateChange?.("countdown");
    let remaining = delaySec;
    const stepDelay = () => {
      if (cancelled) return;
      if (remaining <= 0) {
        onCountdown?.(0, "");
        beginRecording();
        return;
      }
      const label =
        remaining === 3
          ? "Ready"
          : remaining === 2
            ? "Set"
            : remaining === 1
              ? "Go"
              : `${remaining}`;
      onCountdown?.(remaining, label);
      remaining--;
      delayTimerId = setTimeout(stepDelay, 1000);
    };
    stepDelay();
  } else {
    beginRecording();
  }

  return { stop, cancel, promise };
}
