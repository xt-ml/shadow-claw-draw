/**
 * .agents/scripts/components/shadow-claw-draw-export-panel.js
 *
 * Animation Export & Press Panel (<shadow-claw-draw-export-panel>).
 * Local-first export (GIMP GIF89a, APNG, SMIL/CSS Animated SVG, WebM, Sprite Sheet)
 * plus optional lazy CDN accelerators (Gifski, Gifsicle lossy, FFmpeg MP4),
 * OPFS save, download, and GIFWorks-ported Web Share API.
 */

/** @import {
 *   AnimationDocument,
 *   EncodeAnimationResult,
 *   ExportProgressState,
 *   NormalizedAnimationAudioTrack,
 * } from "../types.js" */

import { SHARED_STYLES } from "./shadow-claw-draw-styles/shadow-claw-draw-styles.js";
import { scdraw } from "../shadow-claw-draw-engine/scdraw.js";
import { effect } from "../shadow-claw-draw-signals.js";
import { formatFileSize } from "shadow-claw/utils/workspace-fs";
import { resolveOutputDimensions } from "../shadow-claw-draw-encoders/resolve-output-dimensions.js";
import { qualityToCrf } from "../shadow-claw-draw-encoders/quality-to-crf.js";
import { computeVideoBitsPerSecond } from "../shadow-claw-draw-encoders/compute-video-bits-per-second.js";

import {
  BaseElement,
  defineElement,
} from "shadow-claw/components/shadow-claw-element";

/**
 * Animation export settings, preview, OPFS save, and Web Share panel (`<shadow-claw-draw-export-panel>`).
 */
export class ShadowClawDrawExportPanel extends BaseElement {
  constructor() {
    super();
    if (this.attachShadow) {
      this.attachShadow({ mode: "open" });
    }
    /** @type {(() => void) | null} */
    this._dispose = null;
    /** @type {({ ok: true, format: string } & EncodeAnimationResult) | null} */
    this._lastExport = null;
    /** @type {string | null} */
    this._previewUrl = null;
    /** @type {string} */
    this._lastSolidBg = "#ffffff";
  }

  /**
   * Renders the panel, binds export settings handlers, and subscribes to DrawEngine signals.
   * @returns {void}
   */
  connectedCallback() {
    this.render();
    this._attachListeners();
    this._dispose = effect(() => {
      const anim = scdraw.animationDoc.get();
      const prog = scdraw.exportProgress.get();
      const audio = scdraw.animationAudio.get();
      this._syncUI(anim, prog, audio);
    });
  }

  /**
   * Disposes reactive subscriptions and revokes preview Object URLs on detach.
   * @returns {void}
   */
  disconnectedCallback() {
    if (this._dispose) {
      this._dispose();
      this._dispose = null;
    }
    if (this._previewUrl) {
      try {
        URL.revokeObjectURL(this._previewUrl);
      } catch (_) {}
      this._previewUrl = null;
    }
  }

  /**
   * Synchronizes format controls, background inputs, dimension preview, and progress bar.
   * @param {AnimationDocument | null | undefined} anim
   * @param {ExportProgressState | null | undefined} prog
   * @param {NormalizedAnimationAudioTrack | null | undefined} audio
   * @returns {void}
   */
  _syncUI(anim, prog, audio) {
    const root = this.shadowRoot;
    if (!root || !anim) return;
    const es = anim.exportSettings || {};
    const fmt = es.format || "gif";

    const fmtSel = /** @type {HTMLSelectElement | null} */ (
      root.getElementById("scdraw-exp-format")
    );
    if (fmtSel) fmtSel.value = fmt;

    const bg = anim.background || "#ffffff";
    const isTrans = bg === "transparent";
    if (!isTrans && /^#[0-9a-f]{6}$/i.test(bg)) {
      this._lastSolidBg = bg;
    }
    const bgTransChk = /** @type {HTMLInputElement | null} */ (
      root.getElementById("scdraw-exp-bg-transparent")
    );
    const bgColorIn = /** @type {HTMLInputElement | null} */ (
      root.getElementById("scdraw-exp-bg-color")
    );
    if (bgTransChk) bgTransChk.checked = isTrans;
    if (bgColorIn) {
      bgColorIn.disabled = isTrans;
      if (/^#[0-9a-f]{6}$/i.test(bg)) {
        bgColorIn.value = bg;
      } else if (this._lastSolidBg) {
        bgColorIn.value = this._lastSolidBg;
      }
    }

    const resSec = root.getElementById("scdraw-exp-sec-resolution");
    const resSel = /** @type {HTMLSelectElement | null} */ (
      root.getElementById("scdraw-exp-resolution")
    );
    const customDims = root.getElementById("scdraw-exp-custom-dims");
    const outWIn = /** @type {HTMLInputElement | null} */ (
      root.getElementById("scdraw-exp-out-w")
    );
    const outHIn = /** @type {HTMLInputElement | null} */ (
      root.getElementById("scdraw-exp-out-h")
    );
    const dimOut = root.getElementById("scdraw-exp-dim-out");
    const preset = es.resolutionPreset || "source";
    if (resSec) resSec.hidden = fmt === "svg";
    if (resSel) resSel.value = preset;
    if (customDims) customDims.hidden = preset !== "custom" || fmt === "svg";
    if (outWIn) {
      outWIn.value = String(es.outputWidth > 0 ? es.outputWidth : anim.width);
    }
    if (outHIn) {
      outHIn.value = String(
        es.outputHeight > 0 ? es.outputHeight : anim.height,
      );
    }
    const resolved = resolveOutputDimensions({
      srcWidth: anim.width,
      srcHeight: anim.height,
      resolutionPreset: preset,
      outputWidth: es.outputWidth || 0,
      outputHeight: es.outputHeight || 0,
      resizeMax: es.resizeMax || 0,
      ensureEven: fmt === "mp4",
    });
    if (dimOut) {
      dimOut.textContent = `${resolved.width}×${resolved.height} px`;
    }

    const qualitySec = root.getElementById("scdraw-exp-sec-quality");
    const qualityIn = /** @type {HTMLInputElement | null} */ (
      root.getElementById("scdraw-exp-quality")
    );
    const qualityVal = root.getElementById("scdraw-exp-quality-val");
    const q = es.quality ?? 85;
    const showQuality =
      fmt === "mp4" ||
      fmt === "webm" ||
      (fmt === "gif" && (es.gifEngine || "native") === "gifski");
    if (qualitySec) qualitySec.hidden = !showQuality;
    if (qualityIn) qualityIn.value = String(q);
    if (qualityVal) {
      if (fmt === "mp4") {
        qualityVal.textContent = `${q}% (CRF ${qualityToCrf(q, "mp4")})`;
      } else if (fmt === "webm") {
        const mbps = (
          computeVideoBitsPerSecond({
            width: resolved.width,
            height: resolved.height,
            fps: anim.fps || 12,
            quality: q,
            videoBitrateKbps: es.videoBitrateKbps || 0,
          }) / 1_000_000
        ).toFixed(1);
        qualityVal.textContent = `${q}% (~${mbps} Mbps)`;
      } else {
        qualityVal.textContent = `${q}%`;
      }
    }

    const videoSec = root.getElementById("scdraw-exp-sec-video");
    const isVideoFmt = fmt === "webm" || fmt === "mp4";
    if (videoSec) videoSec.hidden = !isVideoFmt;
    const incAudioChk = /** @type {HTMLInputElement | null} */ (
      root.getElementById("scdraw-exp-include-audio")
    );
    const audioBrSel = /** @type {HTMLSelectElement | null} */ (
      root.getElementById("scdraw-exp-audio-bitrate")
    );
    const audioStatus = root.getElementById("scdraw-exp-audio-status");
    const audioClearBtn = /** @type {HTMLButtonElement | null} */ (
      root.getElementById("scdraw-exp-audio-clear")
    );
    if (incAudioChk) incAudioChk.checked = es.includeAudio !== false;
    if (audioBrSel) {
      audioBrSel.value = String(es.audioBitrateKbps ?? 128);
      audioBrSel.disabled = es.includeAudio === false;
    }
    if (audioStatus) {
      audioStatus.textContent =
        audio && audio.bytes?.byteLength > 0
          ? `${audio.name} (${formatFileSize(audio.bytes.byteLength)})`
          : "None (attach in Capture or Load Audio)";
    }
    if (audioClearBtn) {
      audioClearBtn.disabled = !(audio && audio.bytes?.byteLength > 0);
    }

    const gifSec = root.getElementById("scdraw-exp-sec-gif");
    const svgSec = root.getElementById("scdraw-exp-sec-svg");
    const sheetSec = root.getElementById("scdraw-exp-sec-sheet");
    if (gifSec) gifSec.hidden = fmt !== "gif";
    if (svgSec) svgSec.hidden = fmt !== "svg";
    if (sheetSec) sheetSec.hidden = fmt !== "spritesheet";

    const engSel = /** @type {HTMLSelectElement | null} */ (
      root.getElementById("scdraw-exp-gif-engine")
    );
    const ditherSel = /** @type {HTMLSelectElement | null} */ (
      root.getElementById("scdraw-exp-dither")
    );
    const colorsIn = /** @type {HTMLInputElement | null} */ (
      root.getElementById("scdraw-exp-colors")
    );
    const optChk = /** @type {HTMLInputElement | null} */ (
      root.getElementById("scdraw-exp-delta")
    );
    const lossyIn = /** @type {HTMLInputElement | null} */ (
      root.getElementById("scdraw-exp-lossy")
    );
    const resizeIn = /** @type {HTMLInputElement | null} */ (
      root.getElementById("scdraw-exp-resize")
    );
    if (engSel) engSel.value = es.gifEngine || "native";
    if (ditherSel) ditherSel.value = es.dither || "bayer";
    if (colorsIn) colorsIn.value = String(es.colors ?? 200);
    if (optChk) optChk.checked = es.optimizeDelta !== false;
    if (lossyIn) lossyIn.value = String(es.gifsicleLossy ?? 0);
    if (resizeIn) resizeIn.value = String(es.resizeMax ?? 0);

    const svgEng = /** @type {HTMLSelectElement | null} */ (
      root.getElementById("scdraw-exp-svg-engine")
    );
    const svgInterp = /** @type {HTMLInputElement | null} */ (
      root.getElementById("scdraw-exp-svg-interp")
    );
    if (svgEng) svgEng.value = es.svgEngine || "smil";
    if (svgInterp) svgInterp.checked = es.svgInterpolate !== false;

    const bar = /** @type {HTMLProgressElement | null} */ (
      root.getElementById("scdraw-exp-progress")
    );
    const stageLbl = root.getElementById("scdraw-exp-stage");
    if (bar) {
      const pct = Math.round((prog?.ratio || 0) * 100);
      bar.hidden = !prog?.active;
      bar.setAttribute("aria-valuenow", String(pct));
      bar.value = pct;
    }
    if (stageLbl) {
      stageLbl.textContent = prog?.active ? prog.stage || "Pressing..." : "";
    }

    const shareBtn = root.getElementById("scdraw-exp-share");
    if (shareBtn) {
      shareBtn.hidden = !(
        this._lastExport &&
        typeof navigator !== "undefined" &&
        typeof navigator.canShare === "function"
      );
    }
  }

  /**
   * Renders the animation into the configured export format and displays an inline preview.
   * @returns {Promise<void>}
   */
  async _runPress() {
    const root = this.shadowRoot;
    const anim = scdraw.animationDoc.get();
    const es = anim.exportSettings || {};
    try {
      const res = await scdraw.exportAnimation({ format: es.format || "gif" });
      this._lastExport = res;

      if (this._previewUrl) {
        try {
          URL.revokeObjectURL(this._previewUrl);
        } catch (_) {}
      }
      const blob = new Blob(
        [/** @type {Uint8Array<ArrayBuffer>} */ (res.bytes)],
        { type: res.mimeType },
      );
      this._previewUrl = URL.createObjectURL(blob);

      const preview = /** @type {HTMLImageElement | null} */ (
        root?.getElementById("scdraw-exp-preview")
      );
      const videoPreview = /** @type {HTMLVideoElement | null} */ (
        root?.getElementById("scdraw-exp-video-preview")
      );
      const isVideo = res.extension === "webm" || res.extension === "mp4";
      if (preview) {
        preview.hidden = isVideo;
        if (isVideo) {
          preview.removeAttribute("src");
        } else {
          preview.src = this._previewUrl;
        }
      }
      if (videoPreview) {
        videoPreview.hidden = !isVideo;
        if (isVideo) {
          videoPreview.src = this._previewUrl;
        } else {
          videoPreview.removeAttribute("src");
        }
      }
      const sizeOut = root?.getElementById("scdraw-exp-size");
      if (sizeOut) {
        const audioTag = res.hasAudio ? " + audio" : "";
        sizeOut.textContent = `${formatFileSize(res.bytes.byteLength)} (${res.engineUsed}${audioTag})`;
      }
      const dlBtn = /** @type {HTMLButtonElement | null} */ (
        root?.getElementById("scdraw-exp-download")
      );
      const saveBtn = /** @type {HTMLButtonElement | null} */ (
        root?.getElementById("scdraw-exp-opfs")
      );
      const shareBtn = root?.getElementById("scdraw-exp-share");
      if (dlBtn) dlBtn.disabled = false;
      if (saveBtn) saveBtn.disabled = false;
      if (shareBtn) {
        shareBtn.hidden = !(
          typeof navigator !== "undefined" &&
          typeof navigator.canShare === "function"
        );
      }
    } catch (err) {
      scdraw.statusMessage.set(
        `Export failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  /**
   * Attaches change/click listeners for export settings, rendering, download, OPFS save, and sharing.
   * @returns {void}
   */
  _attachListeners() {
    const root = this.shadowRoot;
    if (!root) return;

    /**
     * Dispatches a partial update to `animationDoc.exportSettings`.
     * @param {Record<string, any>} patch
     * @returns {void}
     */
    const patchExport = (patch) => {
      scdraw.dispatchAnimationCommand({ type: "set_export_settings", patch });
    };

    root
      .getElementById("scdraw-exp-format")
      ?.addEventListener("change", (e) => {
        const target = /** @type {HTMLSelectElement | null} */ (e.target);
        if (target) patchExport({ format: target.value });
      });
    root
      .getElementById("scdraw-exp-bg-transparent")
      ?.addEventListener("change", (e) => {
        const target = /** @type {HTMLInputElement | null} */ (e.target);
        if (!target) return;
        const background = target.checked
          ? "transparent"
          : this._lastSolidBg || "#ffffff";
        scdraw.dispatchAnimationCommand({
          type: "set_background",
          background,
        });
      });
    root
      .getElementById("scdraw-exp-bg-color")
      ?.addEventListener("input", (e) => {
        const target = /** @type {HTMLInputElement | null} */ (e.target);
        if (!target) return;
        this._lastSolidBg = target.value;
        const bgTransChk = /** @type {HTMLInputElement | null} */ (
          root.getElementById("scdraw-exp-bg-transparent")
        );
        if (bgTransChk) bgTransChk.checked = false;
        scdraw.dispatchAnimationCommand({
          type: "set_background",
          background: target.value,
        });
      });
    root
      .getElementById("scdraw-exp-resolution")
      ?.addEventListener("change", (e) => {
        const target = /** @type {HTMLSelectElement | null} */ (e.target);
        if (target) patchExport({ resolutionPreset: target.value });
      });
    root.getElementById("scdraw-exp-out-w")?.addEventListener("change", (e) => {
      const target = /** @type {HTMLInputElement | null} */ (e.target);
      if (target) patchExport({ outputWidth: Number(target.value) || 0 });
    });
    root.getElementById("scdraw-exp-out-h")?.addEventListener("change", (e) => {
      const target = /** @type {HTMLInputElement | null} */ (e.target);
      if (target) patchExport({ outputHeight: Number(target.value) || 0 });
    });
    root
      .getElementById("scdraw-exp-quality")
      ?.addEventListener("input", (e) => {
        const target = /** @type {HTMLInputElement | null} */ (e.target);
        if (target) patchExport({ quality: Number(target.value) || 85 });
      });
    root
      .getElementById("scdraw-exp-include-audio")
      ?.addEventListener("change", (e) => {
        const target = /** @type {HTMLInputElement | null} */ (e.target);
        if (target) patchExport({ includeAudio: target.checked });
      });
    root
      .getElementById("scdraw-exp-audio-bitrate")
      ?.addEventListener("change", (e) => {
        const target = /** @type {HTMLSelectElement | null} */ (e.target);
        if (target)
          patchExport({ audioBitrateKbps: Number(target.value) || 128 });
      });
    root
      .getElementById("scdraw-exp-audio-load")
      ?.addEventListener("click", () => {
        root.getElementById("scdraw-exp-audio-file")?.click();
      });
    root
      .getElementById("scdraw-exp-audio-file")
      ?.addEventListener("change", async (e) => {
        const target = /** @type {HTMLInputElement | null} */ (e.target);
        const file = target?.files?.[0];
        if (!file || !target) return;
        try {
          const bytes = new Uint8Array(await file.arrayBuffer());
          scdraw.setAnimationAudio({
            name: file.name || "audio.webm",
            mimeType: file.type || "audio/webm",
            bytes,
            source: "file",
          });
        } catch (err) {
          scdraw.statusMessage.set(
            `Audio load failed: ${err instanceof Error ? err.message : String(err)}`,
          );
        } finally {
          target.value = "";
        }
      });
    root
      .getElementById("scdraw-exp-audio-clear")
      ?.addEventListener("click", () => {
        scdraw.clearAnimationAudio();
      });
    root
      .getElementById("scdraw-exp-gif-engine")
      ?.addEventListener("change", (e) => {
        const target = /** @type {HTMLSelectElement | null} */ (e.target);
        if (target) patchExport({ gifEngine: target.value });
      });
    root
      .getElementById("scdraw-exp-dither")
      ?.addEventListener("change", (e) => {
        const target = /** @type {HTMLSelectElement | null} */ (e.target);
        if (target) patchExport({ dither: target.value });
      });
    root
      .getElementById("scdraw-exp-colors")
      ?.addEventListener("change", (e) => {
        const target = /** @type {HTMLInputElement | null} */ (e.target);
        if (target) patchExport({ colors: Number(target.value) || 200 });
      });
    root.getElementById("scdraw-exp-delta")?.addEventListener("change", (e) => {
      const target = /** @type {HTMLInputElement | null} */ (e.target);
      if (target) patchExport({ optimizeDelta: target.checked });
    });
    root.getElementById("scdraw-exp-lossy")?.addEventListener("change", (e) => {
      const target = /** @type {HTMLInputElement | null} */ (e.target);
      if (target) patchExport({ gifsicleLossy: Number(target.value) || 0 });
    });
    root
      .getElementById("scdraw-exp-resize")
      ?.addEventListener("change", (e) => {
        const target = /** @type {HTMLInputElement | null} */ (e.target);
        if (target) patchExport({ resizeMax: Number(target.value) || 0 });
      });
    root
      .getElementById("scdraw-exp-svg-engine")
      ?.addEventListener("change", (e) => {
        const target = /** @type {HTMLSelectElement | null} */ (e.target);
        if (target) patchExport({ svgEngine: target.value });
      });
    root
      .getElementById("scdraw-exp-svg-interp")
      ?.addEventListener("change", (e) => {
        const target = /** @type {HTMLInputElement | null} */ (e.target);
        if (target) patchExport({ svgInterpolate: target.checked });
      });
    root
      .getElementById("scdraw-exp-sheet-cols")
      ?.addEventListener("change", (e) => {
        const target = /** @type {HTMLInputElement | null} */ (e.target);
        if (target) patchExport({ spriteColumns: Number(target.value) || 0 });
      });

    root.getElementById("scdraw-exp-press")?.addEventListener("click", () => {
      this._runPress();
    });

    root
      .getElementById("scdraw-exp-download")
      ?.addEventListener("click", () => {
        if (!this._lastExport || !this._previewUrl) return;
        const a = document.createElement("a");
        a.href = this._previewUrl;
        a.download = `animation.${this._lastExport.extension}`;
        a.click();
      });

    root
      .getElementById("scdraw-exp-opfs")
      ?.addEventListener("click", async () => {
        try {
          await scdraw.exportAnimation({
            format: scdraw.animationDoc.get().exportSettings?.format || "gif",
            saveToWorkspace: true,
          });
        } catch (err) {
          scdraw.statusMessage.set(
            `Save failed: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      });

    root
      .getElementById("scdraw-exp-share")
      ?.addEventListener("click", async () => {
        if (!this._lastExport) return;
        const file = new File(
          [/** @type {Uint8Array<ArrayBuffer>} */ (this._lastExport.bytes)],
          `animation.${this._lastExport.extension}`,
          { type: this._lastExport.mimeType },
        );
        if (navigator.canShare?.({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: scdraw.animationDoc.get().name || "ShadowClaw Animation",
            });
          } catch (err) {
            scdraw.statusMessage.set(
              `Share canceled: ${err instanceof Error ? err.message : String(err)}`,
            );
          }
        }
      });
  }

  /**
   * Renders the animation export panel shadow DOM template.
   * @returns {void}
   */
  render() {
    if (!this.shadowRoot) return;
    this.shadowRoot.innerHTML = `
      <style>
        ${SHARED_STYLES}
        :host {
          display: block;
          height: 100%;
          min-width: 0;
          min-height: 0;
          overflow: hidden;
        }
        .scdraw-export__body {
          flex: 1 1 0;
          min-height: 0;
          min-width: 0;
          padding: 0.55rem;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          overflow-y: auto;
          overflow-x: hidden;
          overscroll-behavior: contain;
          -webkit-overflow-scrolling: touch;
          touch-action: pan-y;
          scrollbar-gutter: stable;
          font-size: 0.76rem;
        }
        .scdraw-export__body > * {
          flex-shrink: 0;
        }
        .scdraw-export__row {
          display: grid;
          grid-template-columns: 88px minmax(0, 1fr);
          align-items: center;
          gap: 0.35rem;
          min-width: 0;
        }
        .scdraw-export__row > * {
          min-width: 0;
        }
        .scdraw-export__row select,
        .scdraw-export__row input[type="number"] {
          width: 100%;
          min-width: 0;
        }
        .scdraw-export__actions {
          display: flex;
          flex-wrap: wrap;
          gap: 0.35rem;
        }
        .scdraw-export__preview {
          max-width: 100%;
          max-height: 140px;
          object-fit: contain;
          border-radius: 6px;
          border: 1px solid var(--border);
          background-color: #ffffff;
          background-image:
            linear-gradient(45deg, #cbd5e1 25%, transparent 25%),
            linear-gradient(-45deg, #cbd5e1 25%, transparent 25%),
            linear-gradient(45deg, transparent 75%, #cbd5e1 75%),
            linear-gradient(-45deg, transparent 75%, #cbd5e1 75%);
          background-size: 16px 16px;
          background-position: 0 0, 0 8px, 8px -8px, -8px 0;
        }
      </style>
      <div class="scdraw-panel" role="region" aria-label="Export and Press">
        <div class="scdraw-panel__header">
          <span>Export &amp; Press</span>
          <span id="scdraw-exp-size" class="scdraw-badge">Ready</span>
        </div>
        <div class="scdraw-export__body scdraw-scrollable">
          <div class="scdraw-export__row">
            <label for="scdraw-exp-format">Format</label>
            <select id="scdraw-exp-format" class="scdraw-select">
              <option value="gif">GIF (Animated)</option>
              <option value="apng">APNG (Lossless RGBA)</option>
              <option value="svg">Animated SVG</option>
              <option value="webm">WebM Video</option>
              <option value="mp4">MP4 Video (FFmpeg CDN)</option>
              <option value="spritesheet">PNG Sprite Sheet</option>
            </select>
          </div>

          <div class="scdraw-export__row">
            <label for="scdraw-exp-bg-color">Background</label>
            <div style="display:flex;align-items:center;gap:0.45rem;min-width:0">
              <input id="scdraw-exp-bg-color" type="color" class="scdraw-input" value="#ffffff" aria-label="Animation background color" style="width:36px;height:28px;padding:2px" />
              <label style="display:flex;align-items:center;gap:0.3rem;font-size:0.74rem;white-space:nowrap">
                <input id="scdraw-exp-bg-transparent" type="checkbox" />
                <span>Transparent</span>
              </label>
            </div>
          </div>

          <div id="scdraw-exp-sec-resolution" style="display:flex;flex-direction:column;gap:0.4rem">
            <div class="scdraw-export__row">
              <label for="scdraw-exp-resolution">Resolution</label>
              <select id="scdraw-exp-resolution" class="scdraw-select">
                <option value="source">Canvas Source</option>
                <option value="360p">360p (640×360)</option>
                <option value="480p">480p (854×480)</option>
                <option value="720p">720p (1280×720)</option>
                <option value="1080p">1080p (1920×1080)</option>
                <option value="square-512">Square 512</option>
                <option value="square-1080">Square 1080</option>
                <option value="custom">Custom W×H</option>
              </select>
            </div>
            <div id="scdraw-exp-custom-dims" class="scdraw-export__row" hidden>
              <label for="scdraw-exp-out-w">Output W×H</label>
              <div style="display:flex;align-items:center;gap:0.25rem;min-width:0">
                <input id="scdraw-exp-out-w" type="number" class="scdraw-input" min="16" max="4096" value="800" aria-label="Output width" />
                <span>×</span>
                <input id="scdraw-exp-out-h" type="number" class="scdraw-input" min="16" max="4096" value="600" aria-label="Output height" />
              </div>
            </div>
            <div class="scdraw-export__row">
              <span>Output Size</span>
              <span id="scdraw-exp-dim-out" style="font-size:0.72rem;color:var(--text-secondary)">800×600 px</span>
            </div>
          </div>

          <div id="scdraw-exp-sec-quality" hidden style="display:flex;flex-direction:column;gap:0.3rem">
            <div class="scdraw-export__row">
              <label for="scdraw-exp-quality">Quality</label>
              <div style="display:flex;align-items:center;gap:0.35rem;min-width:0">
                <input id="scdraw-exp-quality" type="range" min="1" max="100" value="85" style="flex:1 1 auto;min-width:0" />
                <span id="scdraw-exp-quality-val" style="font-size:0.7rem;color:var(--text-secondary);white-space:nowrap">85%</span>
              </div>
            </div>
          </div>

          <div id="scdraw-exp-sec-video" hidden style="display:flex;flex-direction:column;gap:0.4rem">
            <label style="display:flex;align-items:center;gap:0.4rem">
              <input id="scdraw-exp-include-audio" type="checkbox" checked />
              <span>Include Audio Track</span>
            </label>
            <div class="scdraw-export__row">
              <label for="scdraw-exp-audio-bitrate">Audio Bitrate</label>
              <select id="scdraw-exp-audio-bitrate" class="scdraw-select">
                <option value="64">64 kbps</option>
                <option value="96">96 kbps</option>
                <option value="128" selected>128 kbps</option>
                <option value="192">192 kbps</option>
                <option value="256">256 kbps</option>
                <option value="320">320 kbps</option>
              </select>
            </div>
            <div class="scdraw-export__row">
              <span>Audio Source</span>
              <span id="scdraw-exp-audio-status" style="font-size:0.72rem;color:var(--text-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">None (attach in Capture or Load Audio)</span>
            </div>
            <div class="scdraw-export__actions">
              <button type="button" id="scdraw-exp-audio-load" class="scdraw-btn scdraw-btn--sm">Load Audio</button>
              <button type="button" id="scdraw-exp-audio-clear" class="scdraw-btn scdraw-btn--sm" disabled>Clear Audio</button>
              <input id="scdraw-exp-audio-file" type="file" accept="audio/*,.wav,.mp3,.ogg,.webm,.m4a,.aac" hidden />
            </div>
          </div>

          <div id="scdraw-exp-sec-gif" style="display:flex;flex-direction:column;gap:0.4rem">
            <div class="scdraw-export__row">
              <label for="scdraw-exp-gif-engine">Engine</label>
              <select id="scdraw-exp-gif-engine" class="scdraw-select">
                <option value="native">Native GIMP (Offline)</option>
                <option value="gifski">Gifski Ultra (CDN)</option>
              </select>
            </div>
            <div class="scdraw-export__row">
              <label for="scdraw-exp-dither">Dither</label>
              <select id="scdraw-exp-dither" class="scdraw-select">
                <option value="bayer">Bayer Positional (Anim)</option>
                <option value="floyd-steinberg">Floyd-Steinberg</option>
                <option value="floyd-steinberg-low-bleed">FS Low-Bleed</option>
                <option value="none">None</option>
              </select>
            </div>
            <div class="scdraw-export__row">
              <label for="scdraw-exp-colors">Colors</label>
              <input id="scdraw-exp-colors" type="number" class="scdraw-input" min="2" max="256" value="200" />
            </div>
            <label style="display:flex;align-items:center;gap:0.4rem">
              <input id="scdraw-exp-delta" type="checkbox" checked />
              <span>GIMP Delta Frame Optimize</span>
            </label>
            <div class="scdraw-export__row">
              <label for="scdraw-exp-lossy">Gifsicle Lossy</label>
              <input id="scdraw-exp-lossy" type="number" class="scdraw-input" min="0" max="200" value="0" title="0 = off (offline). >0 runs optional Gifsicle CDN lossy pass" />
            </div>
            <div class="scdraw-export__row">
              <label for="scdraw-exp-resize">Max Size (px)</label>
              <input id="scdraw-exp-resize" type="number" class="scdraw-input" min="0" max="4096" value="0" />
            </div>
          </div>

          <div id="scdraw-exp-sec-svg" hidden style="display:flex;flex-direction:column;gap:0.4rem">
            <div class="scdraw-export__row">
              <label for="scdraw-exp-svg-engine">SVG Mode</label>
              <select id="scdraw-exp-svg-engine" class="scdraw-select">
                <option value="smil">SMIL (&lt;animate&gt;)</option>
                <option value="css">CSS @keyframes</option>
              </select>
            </div>
            <label style="display:flex;align-items:center;gap:0.4rem">
              <input id="scdraw-exp-svg-interp" type="checkbox" checked />
              <span>Interpolate matching IDs</span>
            </label>
          </div>

          <div id="scdraw-exp-sec-sheet" hidden style="display:flex;flex-direction:column;gap:0.4rem">
            <div class="scdraw-export__row">
              <label for="scdraw-exp-sheet-cols">Columns</label>
              <input id="scdraw-exp-sheet-cols" type="number" class="scdraw-input" min="0" max="64" value="0" />
            </div>
          </div>

          <progress id="scdraw-exp-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" max="100" value="0" hidden style="width:100%"></progress>
          <span id="scdraw-exp-stage" aria-live="polite" style="font-size:0.72rem;color:var(--text-secondary)"></span>

          <div class="scdraw-export__actions">
            <button type="button" id="scdraw-exp-press" class="scdraw-btn scdraw-btn--sm scdraw-btn--primary">Press / Render</button>
            <button type="button" id="scdraw-exp-download" class="scdraw-btn scdraw-btn--sm" disabled>Download</button>
            <button type="button" id="scdraw-exp-opfs" class="scdraw-btn scdraw-btn--sm" disabled>Save OPFS</button>
            <button type="button" id="scdraw-exp-share" class="scdraw-btn scdraw-btn--sm" hidden>Share</button>
          </div>

          <img id="scdraw-exp-preview" class="scdraw-export__preview" alt="Exported animation preview" hidden />
          <video id="scdraw-exp-video-preview" class="scdraw-export__preview" controls playsinline hidden></video>
        </div>
      </div>
    `;
  }
}

defineElement("shadow-claw-draw-export-panel", ShadowClawDrawExportPanel);
