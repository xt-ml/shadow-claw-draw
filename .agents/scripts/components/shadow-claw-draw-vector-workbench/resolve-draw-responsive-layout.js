/**
 * .agents/scripts/components/shadow-claw-draw-vector-workbench/resolve-draw-responsive-layout.js
 */

/** @import { DrawResponsiveLayout } from "../types.js" */

/**
 * Resolves panel visibility and breakpoint tier for Vector Studio workbench.
 * @param {{
 *   containerWidth?: number,
 *   mobileTab?: string,
 *   panelVisibility?: { toolbox?: boolean | null, layers?: boolean | null, inspector?: boolean | null },
 * }} [params]
 * @returns {DrawResponsiveLayout}
 */
export function resolveDrawResponsiveLayout({
  containerWidth = 1200,
  mobileTab = "canvas",
  panelVisibility = {},
} = {}) {
  const tier =
    containerWidth < 640
      ? "mobile"
      : containerWidth < 1024
        ? "tablet"
        : "desktop";

  const toolboxOverride =
    typeof panelVisibility?.toolbox === "boolean"
      ? panelVisibility.toolbox
      : null;
  const layersOverride =
    typeof panelVisibility?.layers === "boolean"
      ? panelVisibility.layers
      : null;
  const inspectorOverride =
    typeof panelVisibility?.inspector === "boolean"
      ? panelVisibility.inspector
      : null;

  if (tier === "mobile") {
    return {
      tier,
      showToolbox: toolboxOverride ?? true,
      showCanvas: mobileTab === "canvas",
      showLayers: mobileTab === "layers",
      showInspector: mobileTab === "inspector" || mobileTab === "xml",
    };
  }
  if (tier === "tablet") {
    return {
      tier,
      showToolbox: toolboxOverride ?? true,
      showCanvas: true,
      showLayers: layersOverride ?? mobileTab === "layers",
      showInspector: inspectorOverride ?? false,
    };
  }
  return {
    tier,
    showToolbox: toolboxOverride ?? true,
    showCanvas: true,
    showLayers: layersOverride ?? false,
    showInspector: inspectorOverride ?? false,
  };
}
