/**
 * .agents/scripts/components/shadow-claw-draw-styles/setup-workbench-fullscreen.js
 */

/** @import {
 *   SetupWorkbenchFullscreenOptions,
 *   WorkbenchFullscreenController,
 * } from "shadow-claw/utils/workbench-fullscreen" */

import { setupWorkbenchFullscreen as setupSharedWorkbenchFullscreen } from "shadow-claw/utils/workbench-fullscreen";

/**
 * Binds ShadowClaw Draw fullscreen classes and selectors to a studio workbench controller.
 * @param {SetupWorkbenchFullscreenOptions} [options]
 * @returns {WorkbenchFullscreenController}
 */
export function setupWorkbenchFullscreen(options = {}) {
  return setupSharedWorkbenchFullscreen({
    workbenchClass: "scdraw-workbench--fullscreen",
    pageClass: "scdraw-workbench-page--fullscreen",
    activeBtnClass: "scdraw-btn--active",
    labelSelector: ".scdraw-fullscreen-label",
    iconSelector: ".scdraw-fullscreen-icon",
    enterIconSelector: ".scdraw-fullscreen-icon--enter",
    ...options,
  });
}
