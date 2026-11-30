import test from "node:test";
import assert from "node:assert/strict";
import { resolveAnimationResponsiveLayout } from "./resolve-animation-responsive-layout.js";

test("Animation Workbench layout resolver: mobile-first tabs vs tablet/desktop multi-pane", () => {
  const mobStage = resolveAnimationResponsiveLayout({
    containerWidth: 393,
    mobileTab: "stage",
  });
  assert.equal(mobStage.tier, "mobile");
  assert.equal(mobStage.showStage, true);
  assert.equal(mobStage.showToolbox, true);
  assert.equal(mobStage.showTimeline, false);
  assert.equal(mobStage.showLayers, false);
  assert.equal(mobStage.showRight, false);

  const mobTimeline = resolveAnimationResponsiveLayout({
    containerWidth: 393,
    mobileTab: "timeline",
  });
  assert.equal(mobTimeline.showStage, false);
  assert.equal(mobTimeline.showTimeline, true);

  const tablet = resolveAnimationResponsiveLayout({ containerWidth: 800 });
  assert.equal(tablet.tier, "tablet");
  assert.equal(tablet.showStage, true);
  assert.equal(tablet.showTimeline, true);
  assert.equal(tablet.showToolbox, true);
  assert.equal(tablet.showLayers, false);
  assert.equal(tablet.showRight, false);

  const desktop = resolveAnimationResponsiveLayout({
    containerWidth: 1280,
    panelVisibility: { toolbox: false, timeline: false },
  });
  assert.equal(desktop.tier, "desktop");
  assert.equal(desktop.showToolbox, false);
  assert.equal(desktop.showTimeline, false);
  assert.equal(desktop.showStage, true);
  assert.equal(desktop.showLayers, false);
  assert.equal(desktop.showRight, false);
});
