import test from "node:test";
import assert from "node:assert/strict";
import { resolveBitmapResponsiveLayout } from "./resolve-bitmap-responsive-layout.js";

test("Bitmap Workbench layout resolver: mobile tabs vs tablet/desktop multi-pane", () => {
  const mobile = resolveBitmapResponsiveLayout({
    containerWidth: 390,
    mobileTab: "filters",
  });
  assert.equal(mobile.tier, "mobile");
  assert.equal(mobile.showCanvas, false);
  assert.equal(mobile.showFilters, true);

  const tablet = resolveBitmapResponsiveLayout({ containerWidth: 768 });
  assert.equal(tablet.tier, "tablet");
  assert.equal(tablet.showCanvas, true);
  assert.equal(tablet.showLayers, false);
  assert.equal(tablet.showFilters, false);

  const desktop = resolveBitmapResponsiveLayout({ containerWidth: 1280 });
  assert.equal(desktop.tier, "desktop");
  assert.equal(desktop.showCanvas, true);
  assert.equal(desktop.showLayers, false);
  assert.equal(desktop.showFilters, false);

  const desktopNoToolbox = resolveBitmapResponsiveLayout({
    containerWidth: 1280,
    panelVisibility: { toolbox: false },
  });
  assert.equal(desktopNoToolbox.showToolbox, false);
  assert.equal(desktopNoToolbox.showLayers, false);
  assert.equal(desktopNoToolbox.showFilters, false);

  const desktopNoLayers = resolveBitmapResponsiveLayout({
    containerWidth: 1280,
    panelVisibility: { layers: false },
  });
  assert.equal(desktopNoLayers.showToolbox, true);
  assert.equal(desktopNoLayers.showLayers, false);
  assert.equal(desktopNoLayers.showFilters, false);

  const desktopNoFilters = resolveBitmapResponsiveLayout({
    containerWidth: 1280,
    panelVisibility: { filters: false },
  });
  assert.equal(desktopNoFilters.showToolbox, true);
  assert.equal(desktopNoFilters.showLayers, false);
  assert.equal(desktopNoFilters.showFilters, false);

  const desktopFullStage = resolveBitmapResponsiveLayout({
    containerWidth: 1280,
    panelVisibility: { toolbox: false, layers: false, filters: false },
  });
  assert.deepEqual(desktopFullStage, {
    tier: "desktop",
    showToolbox: false,
    showCanvas: true,
    showLayers: false,
    showFilters: false,
  });

  const tabletLayersShown = resolveBitmapResponsiveLayout({
    containerWidth: 768,
    panelVisibility: { layers: true },
  });
  assert.equal(tabletLayersShown.showLayers, true);
  assert.equal(tabletLayersShown.showFilters, false);

  const tabletPanelsHidden = resolveBitmapResponsiveLayout({
    containerWidth: 768,
    panelVisibility: { toolbox: false, filters: false },
  });
  assert.equal(tabletPanelsHidden.showToolbox, false);
  assert.equal(tabletPanelsHidden.showFilters, false);
  assert.equal(tabletPanelsHidden.showCanvas, true);

  const mobileNoToolbox = resolveBitmapResponsiveLayout({
    containerWidth: 390,
    mobileTab: "layers",
    panelVisibility: { toolbox: false },
  });
  assert.equal(mobileNoToolbox.showToolbox, false);
  assert.equal(mobileNoToolbox.showCanvas, false);
  assert.equal(mobileNoToolbox.showLayers, true);
  assert.equal(mobileNoToolbox.showFilters, false);
});
