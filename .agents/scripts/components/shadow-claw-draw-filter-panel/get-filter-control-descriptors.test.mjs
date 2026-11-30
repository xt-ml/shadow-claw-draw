import test from "node:test";
import assert from "node:assert/strict";
import { getFilterControlDescriptors } from "./get-filter-control-descriptors.js";
import { createDefaultFilters } from "../../shadow-claw-draw-filters/create-default-filters.js";

test("Filter Panel helper: getFilterControlDescriptors exposes all 10 filter groups from x-canvas-image-manipulation", () => {
  const filters = createDefaultFilters();
  const descriptors = getFilterControlDescriptors(filters, "#000000");
  assert.equal(descriptors.length, 10);
  const shadowGroup = descriptors.find((d) => d.key === "shadow");
  assert.ok(shadowGroup);
  assert.equal(shadowGroup.isShadowGroup, true);
  assert.equal(shadowGroup.subControls.length, 3);
  assert.equal(shadowGroup.shadowColor, "#000000");
});
