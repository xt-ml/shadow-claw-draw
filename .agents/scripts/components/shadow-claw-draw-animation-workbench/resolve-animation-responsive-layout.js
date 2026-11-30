/**
 * .agents/scripts/components/shadow-claw-draw-animation-workbench/resolve-animation-responsive-layout.js
 */

/** @import { AnimationResponsiveLayout } from "../types.js" */

/**
 * Resolves panel visibility and breakpoint tier for Animation Studio workbench.
 * @param {{
 *   containerWidth?: number,
 *   mobileTab?: string,
 *   panelVisibility?: {
 *     toolbox?: boolean | null,
 *     timeline?: boolean | null,
 *     layers?: boolean | null,
 *     right?: boolean | null,
 *   },
 * }} [params]
 * @returns {AnimationResponsiveLayout}
 */
export function resolveAnimationResponsiveLayout({
  containerWidth = 1200,
  mobileTab = "stage",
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
  const timelineOverride =
    typeof panelVisibility?.timeline === "boolean"
      ? panelVisibility.timeline
      : null;
  const layersOverride =
    typeof panelVisibility?.layers === "boolean"
      ? panelVisibility.layers
      : null;
  const rightOverride =
    typeof panelVisibility?.right === "boolean" ? panelVisibility.right : null;

  if (tier === "mobile") {
    return {
      tier,
      showToolbox: toolboxOverride ?? true,
      showStage: mobileTab === "stage",
      showTimeline: mobileTab === "timeline",
      showLayers: mobileTab === "layers",
      showRight: mobileTab === "export" || mobileTab === "capture",
    };
  }
  if (tier === "tablet") {
    return {
      tier,
      showToolbox: toolboxOverride ?? true,
      showStage: true,
      showTimeline: timelineOverride ?? true,
      showLayers: layersOverride ?? false,
      showRight: rightOverride ?? false,
    };
  }
  return {
    tier,
    showToolbox: toolboxOverride ?? true,
    showStage: true,
    showTimeline: timelineOverride ?? true,
    showLayers: layersOverride ?? false,
    showRight: rightOverride ?? false,
  };
}
