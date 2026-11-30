/**
 * .agents/scripts/components/shadow-claw-draw-resize-handle.js
 *
 * Accessible, touch-friendly split-pane resize handle (<shadow-claw-draw-resize-handle>).
 * Delegates to ShadowClaw's shared `<shadow-claw-resize-handle>` base element while
 * preserving the `scdraw-resize` / `scdraw-resize-end` custom event contract.
 */

/** @import { ResizeHandleCustomEventDetail } from "./types.js" */

import { defineElement } from "shadow-claw/components/shadow-claw-element";
import { ShadowClawResizeHandle } from "shadow-claw/components/shadow-claw-resize-handle";

/**
 * Accessible split-pane resize handle custom element (`<shadow-claw-draw-resize-handle>`).
 */
export class ShadowClawDrawResizeHandle extends ShadowClawResizeHandle {
  /**
   * Lifecycle hook initializing default resize step and forwarding `shadow-claw-resize` events.
   * @returns {void}
   */
  connectedCallback() {
    if (
      typeof this.getAttribute !== "function" ||
      typeof this.addEventListener !== "function"
    ) {
      return;
    }

    if (
      typeof this.hasAttribute === "function" &&
      !this.hasAttribute("step") &&
      typeof this.setAttribute === "function"
    ) {
      this.setAttribute("step", "12");
    }

    super.connectedCallback();

    if (typeof this.addEventListener === "function") {
      /** @param {Event} e */
      const onResize = (e) => {
        const detail =
          /** @type {CustomEvent<ResizeHandleCustomEventDetail>} */ (e).detail;
        this.dispatchEvent(
          new CustomEvent("scdraw-resize", {
            bubbles: true,
            composed: true,
            detail,
          }),
        );
      };
      /** @param {Event} e */
      const onResizeEnd = (e) => {
        const detail =
          /** @type {CustomEvent<ResizeHandleCustomEventDetail>} */ (e).detail;
        this.dispatchEvent(
          new CustomEvent("scdraw-resize-end", {
            bubbles: true,
            composed: true,
            detail,
          }),
        );
      };
      this.addEventListener("shadow-claw-resize", onResize);
      this.addEventListener("shadow-claw-resize-end", onResizeEnd);
      this.addCleanup(() => {
        this.removeEventListener("shadow-claw-resize", onResize);
        this.removeEventListener("shadow-claw-resize-end", onResizeEnd);
      });
    }
  }
}

defineElement("shadow-claw-draw-resize-handle", ShadowClawDrawResizeHandle);
