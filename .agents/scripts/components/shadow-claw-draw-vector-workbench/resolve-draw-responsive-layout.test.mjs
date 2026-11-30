import test from "node:test";
import assert from "node:assert/strict";
import { resolveDrawResponsiveLayout } from "./resolve-draw-responsive-layout.js";

test("Vector Workbench layout resolver: mobile-first stacked vs tablet/desktop studio grid", () => {
  const mobile = resolveDrawResponsiveLayout({
    containerWidth: 390,
    mobileTab: "canvas",
  });
  assert.equal(mobile.tier, "mobile");
  assert.equal(mobile.showCanvas, true);
  assert.equal(mobile.showLayers, false);
  assert.equal(mobile.showInspector, false);

  const mobileLayers = resolveDrawResponsiveLayout({
    containerWidth: 390,
    mobileTab: "layers",
  });
  assert.equal(mobileLayers.showCanvas, false);
  assert.equal(mobileLayers.showLayers, true);

  const tablet = resolveDrawResponsiveLayout({ containerWidth: 768 });
  assert.equal(tablet.tier, "tablet");
  assert.equal(tablet.showCanvas, true);
  assert.equal(tablet.showLayers, false);
  assert.equal(tablet.showInspector, false);

  const desktop = resolveDrawResponsiveLayout({ containerWidth: 1280 });
  assert.equal(desktop.tier, "desktop");
  assert.equal(desktop.showToolbox, true);
  assert.equal(desktop.showCanvas, true);
  assert.equal(desktop.showLayers, false);
  assert.equal(desktop.showInspector, false);

  const desktopFullStage = resolveDrawResponsiveLayout({
    containerWidth: 1280,
    panelVisibility: { toolbox: false, layers: false, inspector: false },
  });
  assert.deepEqual(desktopFullStage, {
    tier: "desktop",
    showToolbox: false,
    showCanvas: true,
    showLayers: false,
    showInspector: false,
  });

  const tabletLayersShown = resolveDrawResponsiveLayout({
    containerWidth: 768,
    panelVisibility: { layers: true },
  });
  assert.equal(tabletLayersShown.showLayers, true);
  assert.equal(tabletLayersShown.showInspector, false);

  const mobileNoToolbox = resolveDrawResponsiveLayout({
    containerWidth: 390,
    mobileTab: "inspector",
    panelVisibility: { toolbox: false },
  });
  assert.equal(mobileNoToolbox.showToolbox, false);
  assert.equal(mobileNoToolbox.showCanvas, false);
  assert.equal(mobileNoToolbox.showInspector, true);
});
