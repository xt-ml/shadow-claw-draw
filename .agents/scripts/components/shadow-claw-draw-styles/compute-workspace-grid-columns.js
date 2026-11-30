/**
 * .agents/scripts/components/shadow-claw-draw-styles/compute-workspace-grid-columns.js
 */

/** @import { WorkspaceGridColumnsOptions } from "../types.js" */

/**
 * Builds CSS `grid-template-columns` tracks for desktop workbench layouts.
 * @param {WorkspaceGridColumnsOptions} [options]
 * @returns {string}
 */
export function computeWorkspaceGridColumns({
  showToolbox = true,
  showLayers = true,
  showSecondary = true,
  toolboxTrack = "156px",
  layersVar = "var(--layers-width)",
  secondaryVar = "var(--filters-width)",
} = {}) {
  /** @type {string[]} */
  const cols = [];
  if (showToolbox) cols.push(toolboxTrack);
  cols.push("minmax(0, 1fr)");
  if (showLayers) cols.push("auto", layersVar);
  if (showSecondary) cols.push("auto", secondaryVar);
  return cols.join(" ");
}
