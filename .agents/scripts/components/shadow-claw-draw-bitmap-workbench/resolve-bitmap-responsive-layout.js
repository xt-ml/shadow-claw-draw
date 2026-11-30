/**
 * .agents/scripts/components/shadow-claw-draw-bitmap-workbench/resolve-bitmap-responsive-layout.js
 */

/** @import { BitmapResponsiveLayout } from "../types.js" */

/**
 * Resolves panel visibility and breakpoint tier for Bitmap Studio workbench.
 * @param {{
 *   containerWidth?: number,
 *   mobileTab?: string,
 *   panelVisibility?: { toolbox?: boolean | null, layers?: boolean | null, filters?: boolean | null },
 * }} [params]
 * @returns {BitmapResponsiveLayout}
 */
export function resolveBitmapResponsiveLayout({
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
  const filtersOverride =
    typeof panelVisibility?.filters === "boolean"
      ? panelVisibility.filters
      : null;

  if (tier === "mobile") {
    return {
      tier,
      showToolbox: toolboxOverride ?? true,
      showCanvas: mobileTab === "canvas",
      showLayers: mobileTab === "layers",
      showFilters: mobileTab === "filters",
    };
  }
  if (tier === "tablet") {
    return {
      tier,
      showToolbox: toolboxOverride ?? true,
      showCanvas: true,
      showLayers: layersOverride ?? mobileTab === "layers",
      showFilters: filtersOverride ?? false,
    };
  }
  return {
    tier,
    showToolbox: toolboxOverride ?? true,
    showCanvas: true,
    showLayers: layersOverride ?? false,
    showFilters: filtersOverride ?? false,
  };
}
