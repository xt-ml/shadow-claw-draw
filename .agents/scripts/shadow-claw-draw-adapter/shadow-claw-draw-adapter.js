/**
 * .agents/scripts/shadow-claw-draw-adapter/shadow-claw-draw-adapter.js
 *
 * ShadowClaw Page Adapter & WebMCP IPC Bridge for ShadowClaw Draw.
 * Coordinates leader election via Web Locks ("shadow-claw-draw-engine"), handles
 * BroadcastChannel IPC ("scdraw-commands", "scdraw-results", "scdraw-state"),
 * and registers declarative tools into navigator/document.modelContext.
 */

import { scdraw } from "../shadow-claw-draw-engine/scdraw.js";
import { TOOLS_METADATA } from "../shadow-claw-draw-tools-metadata.js";
import { createToolAdapterBridge } from "shadow-claw/utils/tool-adapter-bridge";
import { restoreVectorStudioIfDefaultPages } from "./restore-vector-studio-if-default-pages.js";
import { handleToolDispatch } from "./handle-tool-dispatch.js";

const bridge = createToolAdapterBridge({
  lockName: "shadow-claw-draw-engine",
  commandsChannel: "scdraw-commands",
  resultsChannel: "scdraw-results",
  stateChannel: "scdraw-state",
  tools: TOOLS_METADATA,
  dispatch: (name, params) => handleToolDispatch(name, params),
  getStateSnapshot: () => ({
    type: "snapshot",
    status: scdraw.getStatus(),
  }),
});

/** @type {string | null} */
let _restoredForPath = null;

/**
 * Initializes the ShadowClaw Draw WebMCP adapter bridge and restores the Vector Studio
 * workbench on default ShadowClaw Pages fallback mounts.
 * @param {HTMLElement | null | undefined} [container]
 * @returns {Promise<void>}
 */
export async function init(container) {
  const currentPath =
    typeof location !== "undefined" ? location.pathname : null;
  if (currentPath !== _restoredForPath) {
    _restoredForPath = null;
    const restored = restoreVectorStudioIfDefaultPages(container);
    if (restored) {
      _restoredForPath = currentPath;
    }
  }
  return await bridge.init();
}
