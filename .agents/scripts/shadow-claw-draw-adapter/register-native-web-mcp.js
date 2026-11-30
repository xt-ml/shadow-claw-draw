/**
 * .agents/scripts/shadow-claw-draw-adapter/register-native-web-mcp.js
 */

import { TOOLS_METADATA } from "../shadow-claw-draw-tools-metadata.js";
import { registerNativeWebMcp as registerWebMcpTools } from "shadow-claw/utils/tool-adapter-bridge";
import { handleToolDispatch } from "./handle-tool-dispatch.js";

/**
 * Registers all ShadowClaw Draw declarative tools onto browser WebMCP (`modelContext`).
 * @returns {ReturnType<typeof registerWebMcpTools>}
 */
export async function registerNativeWebMcp() {
  return await registerWebMcpTools(TOOLS_METADATA || [], (name, params) =>
    handleToolDispatch(name, params),
  );
}
