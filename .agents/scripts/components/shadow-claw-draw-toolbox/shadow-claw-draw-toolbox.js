/**
 * .agents/scripts/components/shadow-claw-draw-toolbox/shadow-claw-draw-toolbox.js
 *
 * Dual-mode ARIA Tool Palette (<shadow-claw-draw-toolbox mode="vector|bitmap">).
 * Renders crisp inline SVG icons alongside readable text labels.
 * Mobile-first horizontal scrollable chip strip switching to a full-width
 * vertical labeled sidebar inside desktop studio docks.
 */

/** @import { BitmapToolId, VectorToolId } from "../../types.js" */
/** @import { ToolboxMode } from "../types.js" */

import { SHARED_STYLES } from "../shadow-claw-draw-styles/shadow-claw-draw-styles.js";
import { scdraw } from "../../shadow-claw-draw-engine/scdraw.js";
import { effect } from "../../shadow-claw-draw-signals.js";
import { getToolboxItemsForMode } from "./get-toolbox-items-for-mode.js";

import {
  BaseElement,
  defineElement,
} from "shadow-claw/components/shadow-claw-element";

/**
 * Dual-mode ARIA tool palette web component (`<shadow-claw-draw-toolbox>`).
 */
export class ShadowClawDrawToolbox extends BaseElement {
  /**
   * Observed element attributes.
   * @returns {string[]}
   */
  static get observedAttributes() {
    return ["mode", "layout"];
  }

  constructor() {
    super();
    if (this.attachShadow) {
      this.attachShadow({ mode: "open" });
    }
    /** @type {(() => void) | null} */
    this._dispose = null;
  }

  /**
   * Active studio palette mode (`"vector"` or `"bitmap"`).
   * @returns {ToolboxMode}
   */
  get mode() {
    return this.getAttribute("mode") === "bitmap" ? "bitmap" : "vector";
  }

  /**
   * Renders the palette and binds reactive signal updates on DOM connect.
   * @returns {void}
   */
  connectedCallback() {
    this.render();
    this._dispose = effect(() => {
      const mode = this.mode;
      const activeTool =
        mode === "bitmap" && scdraw.activeBitmapTool
          ? scdraw.activeBitmapTool.get()
          : scdraw.activeVectorTool.get();
      const fg = scdraw.fgColor.get();
      const stroke = scdraw.strokeColor.get();
      this._syncState(activeTool, fg, stroke);
    });
  }

  /**
   * Disposes reactive signal subscriptions on detach.
   * @returns {void}
   */
  disconnectedCallback() {
    if (this._dispose) {
      this._dispose();
      this._dispose = null;
    }
  }

  /**
   * Re-renders when `mode` attribute changes.
   * @param {string} name
   * @returns {void}
   */
  attributeChangedCallback(name) {
    if (name === "mode") {
      this.render();
    }
  }

  /**
   * Synchronizes active button selection and color swatches with DrawEngine state.
   * @param {VectorToolId | BitmapToolId} activeTool
   * @param {string} fg
   * @param {string} stroke
   * @returns {void}
   */
  _syncState(activeTool, fg, stroke) {
    if (!this.shadowRoot) return;
    for (const node of this.shadowRoot.querySelectorAll(
      ".scdraw-toolbox__btn",
    )) {
      const btn = /** @type {HTMLElement} */ (node);
      const isSelected = btn.dataset.tool === activeTool;
      btn.setAttribute("aria-pressed", String(isSelected));
      btn.classList.toggle("scdraw-btn--active", isSelected);
    }
    const fgInput = /** @type {HTMLInputElement | null} */ (
      this.shadowRoot.getElementById("scdraw-fg-color")
    );
    if (fgInput && fgInput.value !== fg) {
      fgInput.value = fg;
    }
    const strokeInput = /** @type {HTMLInputElement | null} */ (
      this.shadowRoot.getElementById("scdraw-stroke-color")
    );
    if (strokeInput && strokeInput.value !== stroke) {
      strokeInput.value = stroke;
    }
  }

  /**
   * Renders the toolbox DOM and attaches delegated toolbar and swatch listeners.
   * @returns {void}
   */
  render() {
    if (!this.shadowRoot) return;
    const mode = this.mode;
    const tools = getToolboxItemsForMode(mode);
    const activeTool =
      mode === "bitmap" && scdraw.activeBitmapTool
        ? scdraw.activeBitmapTool.get()
        : scdraw.activeVectorTool.get();

    this.shadowRoot.innerHTML = `
      <style>
        ${SHARED_STYLES}
        :host {
          container-type: inline-size;
          container-name: shadow-claw-draw-toolbox;
          display: block;
          min-width: 0;
          min-height: 0;
          max-width: 100%;
          height: 100%;
          overflow: hidden;
        }
        .scdraw-toolbox {
          display: flex;
          flex-direction: row;
          flex-wrap: nowrap;
          align-items: center;
          gap: 0.35rem;
          padding: 0.4rem;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: 8px;
          overflow-x: auto;
          overflow-y: hidden;
          overscroll-behavior: contain;
          scrollbar-width: thin;
          -webkit-overflow-scrolling: touch;
          touch-action: pan-x;
          min-width: 0;
          max-width: 100%;
        }
        .scdraw-toolbox__items {
          display: flex;
          flex-direction: row;
          flex-wrap: nowrap;
          align-items: center;
          gap: 0.3rem;
          flex: 0 0 auto;
        }
        .scdraw-toolbox__btn {
          flex: 0 0 auto;
          padding: 0.38rem 0.55rem;
          font-size: 0.76rem;
          justify-content: center;
          gap: 0.35rem;
          background: var(--bg-elevated);
          color: var(--text-primary);
        }
        .scdraw-toolbox__icon {
          width: 15px;
          height: 15px;
          flex-shrink: 0;
        }
        .scdraw-toolbox__label {
          font-weight: 600;
          line-height: 1;
        }
        .scdraw-toolbox__key {
          display: none;
          font-size: 0.65rem;
          font-family: var(--mono);
          color: var(--text-muted);
          background: rgba(0, 0, 0, 0.25);
          border: 1px solid var(--border-subtle);
          border-radius: 4px;
          padding: 0.08rem 0.3rem;
          margin-left: auto;
        }
        .scdraw-toolbox__colors {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          padding-right: 0.4rem;
          border-right: 1px solid var(--border-subtle);
          flex-shrink: 0;
        }
        .scdraw-toolbox__swatch-pair {
          display: inline-flex;
          align-items: center;
          gap: 0.25rem;
        }
        .scdraw-toolbox__swatch-label {
          display: none;
          font-size: 0.68rem;
          color: var(--text-secondary);
        }
        .scdraw-toolbox__swatch {
          width: 32px;
          height: 32px;
          padding: 0;
          border: 1px solid var(--border);
          border-radius: 6px;
          background: transparent;
          cursor: pointer;
        }
        .scdraw-toolbox__swap {
          flex-shrink: 0;
        }

        /* Vertical sidebar inside narrow desktop dock (156px) or explicit layout="vertical" */
        @container shadow-claw-draw-toolbox (max-width: 240px) {
          .scdraw-toolbox {
            flex-direction: column;
            align-items: stretch;
            overflow-x: hidden;
            overflow-y: auto;
            touch-action: pan-y;
            scrollbar-gutter: stable;
            height: 100%;
            min-height: 0;
            gap: 0.45rem;
          }
          .scdraw-toolbox__colors {
            order: -1;
            flex-direction: column;
            align-items: stretch;
            padding: 0 0 0.45rem 0;
            border-right: none;
            border-bottom: 1px solid var(--border-subtle);
          }
          .scdraw-toolbox__swatch-pair {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 0.35rem;
          }
          .scdraw-toolbox__swatch-item {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 0.15rem;
          }
          .scdraw-toolbox__swatch-label {
            display: block;
          }
          .scdraw-toolbox__swatch {
            width: 100%;
            height: 28px;
          }
          .scdraw-toolbox__items {
            flex-direction: column;
            align-items: stretch;
            width: 100%;
          }
          .scdraw-toolbox__btn {
            width: 100%;
            justify-content: flex-start;
            padding: 0.42rem 0.5rem;
          }
          .scdraw-toolbox__key {
            display: inline-block;
          }
        }

        :host([layout="vertical"]) .scdraw-toolbox {
          flex-direction: column;
          align-items: stretch;
          overflow-x: hidden;
          overflow-y: auto;
          touch-action: pan-y;
          scrollbar-gutter: stable;
          height: 100%;
          min-height: 0;
          gap: 0.45rem;
        }
        :host([layout="vertical"]) .scdraw-toolbox__colors {
          order: -1;
          flex-direction: column;
          align-items: stretch;
          padding: 0 0 0.45rem 0;
          border-right: none;
          border-bottom: 1px solid var(--border-subtle);
        }
        :host([layout="vertical"]) .scdraw-toolbox__swatch-pair {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.35rem;
        }
        :host([layout="vertical"]) .scdraw-toolbox__swatch-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.15rem;
        }
        :host([layout="vertical"]) .scdraw-toolbox__swatch-label {
          display: block;
        }
        :host([layout="vertical"]) .scdraw-toolbox__swatch {
          width: 100%;
          height: 28px;
        }
        :host([layout="vertical"]) .scdraw-toolbox__items {
          flex-direction: column;
          align-items: stretch;
          width: 100%;
        }
        :host([layout="vertical"]) .scdraw-toolbox__btn {
          width: 100%;
          justify-content: flex-start;
          padding: 0.42rem 0.5rem;
        }
        :host([layout="vertical"]) .scdraw-toolbox__key {
          display: inline-block;
        }

        @media (pointer: coarse) {
          .scdraw-toolbox__btn {
            min-height: 44px;
            padding: 0.45rem 0.65rem;
          }
          .scdraw-toolbox__swatch {
            min-height: 40px;
          }
        }
      </style>
      <div class="scdraw-toolbox scdraw-scrollable" role="toolbar" aria-label="${mode === "bitmap" ? "Bitmap Tools" : "Vector Tools"}">
        <div class="scdraw-toolbox__colors">
          <div class="scdraw-toolbox__swatch-pair">
            <div class="scdraw-toolbox__swatch-item">
              <label class="scdraw-toolbox__swatch-label" for="scdraw-fg-color">${mode === "bitmap" ? "FG" : "Fill"}</label>
              <input
                id="scdraw-fg-color"
                type="color"
                class="scdraw-toolbox__swatch"
                aria-label="${mode === "bitmap" ? "Foreground Color" : "Fill Color"}"
                title="${mode === "bitmap" ? "Foreground Color" : "Fill Color"}"
                value="${scdraw.fgColor.get()}" />
            </div>
            <div class="scdraw-toolbox__swatch-item">
              <label class="scdraw-toolbox__swatch-label" for="scdraw-stroke-color">${mode === "bitmap" ? "BG" : "Stroke"}</label>
              <input
                id="scdraw-stroke-color"
                type="color"
                class="scdraw-toolbox__swatch"
                aria-label="${mode === "bitmap" ? "Background Color" : "Stroke Color"}"
                title="${mode === "bitmap" ? "Background Color" : "Stroke Color"}"
                value="${scdraw.strokeColor.get()}" />
            </div>
          </div>
          <button
            type="button"
            id="scdraw-swap-colors"
            class="scdraw-btn scdraw-btn--sm scdraw-toolbox__swap"
            aria-label="Swap colors"
            title="Swap colors (X)">⇄ Swap</button>
        </div>

        <div class="scdraw-toolbox__items">
          ${tools
            .map(
              (t) => `
            <button
              type="button"
              class="scdraw-btn scdraw-toolbox__btn ${t.id === activeTool ? "scdraw-btn--active" : ""}"
              data-tool="${t.id}"
              aria-label="${t.label} (${t.shortcut})"
              aria-pressed="${t.id === activeTool}"
              title="${t.label} (${t.shortcut})">
              <svg class="scdraw-toolbox__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${t.svgPath}</svg>
              <span class="scdraw-toolbox__label">${t.shortLabel}</span>
              <kbd class="scdraw-toolbox__key" aria-hidden="true">${t.shortcut}</kbd>
            </button>`,
            )
            .join("")}
        </div>
      </div>
    `;

    const toolbar = this.shadowRoot.querySelector(".scdraw-toolbox");
    toolbar?.addEventListener("click", (e) => {
      const target = /** @type {Element | null} */ (e.target);
      if (!target || typeof target.closest !== "function") return;
      const btn = /** @type {HTMLElement | null} */ (
        target.closest(".scdraw-toolbox__btn")
      );
      if (btn) {
        const toolId = btn.dataset.tool || "";
        if (this.mode === "bitmap" && scdraw.activeBitmapTool) {
          scdraw.activeBitmapTool.set(/** @type {BitmapToolId} */ (toolId));
        } else {
          scdraw.activeVectorTool.set(/** @type {VectorToolId} */ (toolId));
        }
        scdraw.statusMessage.set(`Tool: ${btn.getAttribute("aria-label")}`);
        return;
      }
      if (target.closest("#scdraw-swap-colors")) {
        const prevFg = scdraw.fgColor.get();
        scdraw.fgColor.set(scdraw.strokeColor.get());
        scdraw.strokeColor.set(prevFg);
      }
    });

    this.shadowRoot
      .getElementById("scdraw-fg-color")
      ?.addEventListener("input", (e) => {
        const target = /** @type {HTMLInputElement | null} */ (e.target);
        if (target) scdraw.fgColor.set(target.value);
      });

    this.shadowRoot
      .getElementById("scdraw-stroke-color")
      ?.addEventListener("input", (e) => {
        const target = /** @type {HTMLInputElement | null} */ (e.target);
        if (target) scdraw.strokeColor.set(target.value);
      });
  }
}

defineElement("shadow-claw-draw-toolbox", ShadowClawDrawToolbox);
