import test from "node:test";
import assert from "node:assert/strict";
import { installMockDom, MockEvent } from "../../../test/helpers/mock-dom.mjs";
import { scdraw } from "../shadow-claw-draw-engine/scdraw.js";
import { ShadowClawDrawInspector } from "./shadow-claw-draw-inspector.js";

test("DOM: ShadowClawDrawInspector edits artboard, shapes, text, alignment, grouping, and XML mode", async () => {
  const dom = installMockDom();
  try {
    scdraw.newVectorDocument({ width: 500, height: 400 });
    const el = dom.mount(ShadowClawDrawInspector, {
      tagName: "shadow-claw-draw-inspector",
    });

    // No selection -> Artboard controls
    const artW = el.shadowRoot.querySelector("#scdraw-art-w");
    artW.value = "600";
    artW.dispatchEvent(new MockEvent("change", { bubbles: true }));
    const artH = el.shadowRoot.querySelector("#scdraw-art-h");
    artH.value = "450";
    artH.dispatchEvent(new MockEvent("change", { bubbles: true }));
    const artBg = el.shadowRoot.querySelector("#scdraw-art-bg");
    artBg.value = "#eeeeee";
    artBg.dispatchEvent(new MockEvent("input", { bubbles: true }));
    assert.equal(scdraw.vectorDoc.get().width, 600);

    // Add a text element and select it
    const r1 = scdraw.dispatchVectorCommand({
      type: "add_element",
      element: { type: "text", x: 50, y: 80, text: "Hi", fontSize: 24 },
    });
    const r2 = scdraw.dispatchVectorCommand({
      type: "add_element",
      element: { type: "rect", x: 100, y: 100, width: 60, height: 40 },
    });
    const id1 = r1.element.id;
    const id2 = r2.element.id;

    scdraw.selectedIds.set([id1]);
    await Promise.resolve();
    el._syncInspector();
    const fill = el.shadowRoot.querySelector("#scdraw-prop-fill");
    fill.value = "#ff0000";
    fill.dispatchEvent(new MockEvent("input", { bubbles: true }));
    el.shadowRoot.querySelector("#scdraw-prop-nofill").click();
    const stroke = el.shadowRoot.querySelector("#scdraw-prop-stroke");
    stroke.value = "#00ff00";
    stroke.dispatchEvent(new MockEvent("input", { bubbles: true }));
    el.shadowRoot.querySelector("#scdraw-prop-nostroke").click();
    const sw = el.shadowRoot.querySelector("#scdraw-prop-sw");
    sw.value = "4";
    sw.dispatchEvent(new MockEvent("change", { bubbles: true }));
    const op = el.shadowRoot.querySelector("#scdraw-prop-op");
    op.value = "0.75";
    op.dispatchEvent(new MockEvent("input", { bubbles: true }));
    const rot = el.shadowRoot.querySelector("#scdraw-prop-rot");
    rot.value = "30";
    rot.dispatchEvent(new MockEvent("change", { bubbles: true }));
    const txt = el.shadowRoot.querySelector("#scdraw-prop-text");
    txt.value = "Updated";
    txt.dispatchEvent(new MockEvent("input", { bubbles: true }));
    const fsize = el.shadowRoot.querySelector("#scdraw-prop-fsize");
    fsize.value = "36";
    fsize.dispatchEvent(new MockEvent("change", { bubbles: true }));

    // Multi-selection -> align, distribute, z-order, group, ungroup, duplicate, delete
    scdraw.selectedIds.set([id1, id2]);
    el.shadowRoot.querySelector("[data-align='left']")?.click();
    el.shadowRoot.querySelector("[data-dist='horizontal']")?.click();
    el.shadowRoot.querySelector("[data-z='front']")?.click();
    el.shadowRoot.querySelector("#scdraw-group-btn")?.click();
    el.shadowRoot.querySelector("#scdraw-ungroup-btn")?.click();
    el.shadowRoot.querySelector("#scdraw-dup-btn")?.click();
    el.shadowRoot.querySelector("#scdraw-del-btn")?.click();

    // XML mode
    el.setXmlMode(true);
    const xmlEd = el.shadowRoot.querySelector("#scdraw-xml-editor");
    xmlEd.value =
      '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect x="10" y="10" width="50" height="50"/></svg>';
    el.shadowRoot.querySelector("#scdraw-xml-apply")?.click();
    assert.equal(scdraw.vectorDoc.get().width, 320);

    // Toggle XML button
    el.shadowRoot.getElementById("scdraw-toggle-xml")?.click();
    el.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawInspector: invalid XML, group selection, and ungroup actions", () => {
  const dom = installMockDom();
  try {
    scdraw.newVectorDocument({ width: 200, height: 200 });
    const insp = dom.mount(ShadowClawDrawInspector, {
      tagName: "shadow-claw-draw-inspector",
    });
    insp.setXmlMode(true);
    const xmlEd = insp.shadowRoot.querySelector("#scdraw-xml-editor");
    if (xmlEd) {
      xmlEd.value = "not valid xml <<<";
      insp.shadowRoot.querySelector("#scdraw-xml-apply")?.click();
    }
    insp.setXmlMode(false);

    // Add 2 elements, group them, select group
    const e1 = scdraw.dispatchVectorCommand({
      type: "add_element",
      element: { type: "rect", x: 1, y: 1, width: 10, height: 10 },
    }).element.id;
    const e2 = scdraw.dispatchVectorCommand({
      type: "add_element",
      element: { type: "rect", x: 20, y: 20, width: 10, height: 10 },
    }).element.id;
    const grp = scdraw.dispatchVectorCommand({
      type: "group_elements",
      ids: [e1, e2],
    }).group.id;
    scdraw.selectedIds.set([grp]);
    insp._syncInspector();
    insp.shadowRoot.querySelector("#scdraw-ungroup-btn")?.click();
    insp.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawInspector: throws on duplicate/delete when selected element layer is locked", () => {
  const dom = installMockDom();
  try {
    scdraw.newVectorDocument({ width: 200, height: 200 });
    const id1 = scdraw.dispatchVectorCommand({
      type: "add_element",
      element: { type: "rect", x: 1, y: 1, width: 10, height: 10 },
    }).element.id;
    scdraw.selectedIds.set([id1]);
    scdraw.dispatchVectorCommand({
      type: "update_layer",
      layerId: scdraw.vectorDoc.get().layers[0].id,
      patch: { locked: true },
    });
    const insp = dom.mount(ShadowClawDrawInspector, {
      tagName: "shadow-claw-draw-inspector",
    });
    insp._syncInspector();
    assert.throws(
      () => insp.shadowRoot.querySelector("#scdraw-dup-btn")?.click(),
      /locked/i,
    );
    assert.throws(
      () => insp.shadowRoot.querySelector("#scdraw-del-btn")?.click(),
      /locked/i,
    );
    insp.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawInspector: toggles no-fill/no-stroke properties and single-element align", () => {
  const dom = installMockDom();
  try {
    scdraw.newVectorDocument({ width: 300, height: 200 });
    const r = scdraw.dispatchVectorCommand({
      type: "add_element",
      element: { type: "rect", x: 10, y: 10, width: 50, height: 50 },
    });
    const insp = dom.mount(ShadowClawDrawInspector, {
      tagName: "shadow-claw-draw-inspector",
    });
    scdraw.selectedIds.set([r.element.id]);
    insp._syncInspector();
    insp.shadowRoot.querySelector("#scdraw-prop-nofill")?.click();
    insp._syncInspector();
    insp.shadowRoot.querySelector("#scdraw-prop-nofill")?.click();
    insp._syncInspector();
    insp.shadowRoot.querySelector("#scdraw-prop-nostroke")?.click();
    insp._syncInspector();
    insp.shadowRoot.querySelector("#scdraw-prop-nostroke")?.click();
    insp.shadowRoot.querySelector("[data-align='left']")?.click();
    insp.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawInspector: catches locked-layer property edits and handles empty XML apply", () => {
  const dom = installMockDom();
  try {
    scdraw.newVectorDocument({ width: 100, height: 100 });
    const id1 = scdraw.dispatchVectorCommand({
      type: "add_element",
      element: { type: "rect", x: 1, y: 1, width: 10, height: 10 },
    }).element.id;
    scdraw.selectedIds.set([id1]);
    scdraw.dispatchVectorCommand({
      type: "update_layer",
      layerId: scdraw.vectorDoc.get().layers[0].id,
      patch: { locked: true },
    });
    const insp = dom.mount(ShadowClawDrawInspector, {
      tagName: "shadow-claw-draw-inspector",
    });
    insp._updateSelected({ fill: "#000000" }); // hits catch branch
    insp.setXmlMode(true);
    const xed = insp.shadowRoot.querySelector("#scdraw-xml-editor");
    if (xed) xed.value = "";
    insp.shadowRoot.querySelector("#scdraw-xml-apply")?.click();
    insp.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});
