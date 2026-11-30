/**
 * .agents/scripts/components/shadow-claw-draw-styles/resolve-workbench-fullscreen-state.js
 */

/** @import {
 *   WorkbenchFullscreenState,
 *   WorkbenchFullscreenStateOptions,
 * } from "shadow-claw/utils/workbench-fullscreen" */

import { resolveWorkbenchFullscreenState as resolveSharedWorkbenchFullscreenState } from "shadow-claw/utils/workbench-fullscreen";

/**
 * Resolves accessible labels and host class names for a workbench fullscreen state.
 * @param {boolean} isFullscreen
 * @param {WorkbenchFullscreenStateOptions} [options]
 * @returns {WorkbenchFullscreenState}
 */
export function resolveWorkbenchFullscreenState(isFullscreen, options = {}) {
  const resolved = resolveSharedWorkbenchFullscreenState(isFullscreen, {
    hostClass: "scdraw-workbench--fullscreen",
    ...options,
  });
  return {
    ...resolved,
    hostClass: resolved.isFullscreen ? resolved.hostClass : "",
  };
}
