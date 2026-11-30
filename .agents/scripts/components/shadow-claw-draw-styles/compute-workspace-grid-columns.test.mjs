import test from "node:test";
import assert from "node:assert/strict";
import { computeWorkspaceGridColumns } from "./compute-workspace-grid-columns.js";

test("computeWorkspaceGridColumns builds exact CSS grid columns for every panel visibility combination", () => {
  assert.equal(
    computeWorkspaceGridColumns({
      showToolbox: true,
      showLayers: true,
      showSecondary: true,
      secondaryVar: "var(--filters-width)",
    }),
    "156px minmax(0, 1fr) auto var(--layers-width) auto var(--filters-width)",
  );
  assert.equal(
    computeWorkspaceGridColumns({
      showToolbox: false,
      showLayers: true,
      showSecondary: true,
      secondaryVar: "var(--filters-width)",
    }),
    "minmax(0, 1fr) auto var(--layers-width) auto var(--filters-width)",
  );
  assert.equal(
    computeWorkspaceGridColumns({
      showToolbox: true,
      showLayers: false,
      showSecondary: true,
      secondaryVar: "var(--filters-width)",
    }),
    "156px minmax(0, 1fr) auto var(--filters-width)",
  );
  assert.equal(
    computeWorkspaceGridColumns({
      showToolbox: true,
      showLayers: true,
      showSecondary: false,
      secondaryVar: "var(--filters-width)",
    }),
    "156px minmax(0, 1fr) auto var(--layers-width)",
  );
  assert.equal(
    computeWorkspaceGridColumns({
      showToolbox: false,
      showLayers: false,
      showSecondary: false,
      secondaryVar: "var(--filters-width)",
    }),
    "minmax(0, 1fr)",
  );
});
