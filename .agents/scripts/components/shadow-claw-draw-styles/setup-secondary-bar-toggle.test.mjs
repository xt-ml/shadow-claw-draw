import test from "node:test";
import assert from "node:assert/strict";
import { installMockDom } from "../../../../test/helpers/mock-dom.mjs";
import {
  hasSecondaryBarContent,
  setupSecondaryBarToggle,
} from "./setup-secondary-bar-toggle.js";

test("hasSecondaryBarContent returns false for null, empty, or hidden-only containers", () => {
  const dom = installMockDom();
  try {
    assert.equal(hasSecondaryBarContent(null), false);

    const host = dom.document.createElement("div");
    host.innerHTML = `
      <div id="empty"></div>
      <div id="file-only">
        <input type="file" class="hidden" />
        <input type="hidden" value="1" />
      </div>
      <div id="hidden-group">
        <div class="hidden"><button type="button">Hidden</button></div>
        <button type="button" hidden>Attr Hidden</button>
      </div>
      <div id="visible">
        <input type="file" class="hidden" />
        <button type="button" id="btn">New</button>
      </div>
    `;

    assert.equal(hasSecondaryBarContent(host.querySelector("#empty")), false);
    assert.equal(
      hasSecondaryBarContent(host.querySelector("#file-only")),
      false,
    );
    assert.equal(
      hasSecondaryBarContent(host.querySelector("#hidden-group")),
      false,
    );
    assert.equal(hasSecondaryBarContent(host.querySelector("#visible")), true);
  } finally {
    dom.cleanup();
  }
});

test("setupSecondaryBarToggle hides More button when empty and toggles drawer when populated", () => {
  const dom = installMockDom();
  try {
    const emptyHost = dom.document.createElement("div");
    emptyHost.innerHTML = `
      <button type="button" id="more-empty" aria-expanded="false">More ▾</button>
      <div id="bar-empty" class="bar"></div>
    `;
    const emptyBtn = emptyHost.querySelector("#more-empty");
    const emptyBar = emptyHost.querySelector("#bar-empty");
    const emptyCtrl = setupSecondaryBarToggle({
      moreBtn: emptyBtn,
      secondaryBar: emptyBar,
      openClass: "bar--open",
    });
    assert.equal(emptyBtn?.hidden, true);
    assert.equal(emptyBtn?.getAttribute("aria-expanded"), "false");
    assert.equal(emptyCtrl.isOpen(), false);
    emptyBtn?.click();
    assert.equal(emptyCtrl.isOpen(), false);
    assert.equal(emptyBar?.classList.contains("bar--open"), false);

    const host = dom.document.createElement("div");
    host.innerHTML = `
      <button type="button" id="more" aria-expanded="false">More ▾</button>
      <div id="bar" class="bar">
        <button type="button" id="action">New</button>
      </div>
    `;
    const btn = host.querySelector("#more");
    const bar = host.querySelector("#bar");
    const action = host.querySelector("#action");
    /** @type {boolean[]} */
    const states = [];
    const ctrl = setupSecondaryBarToggle({
      moreBtn: btn,
      secondaryBar: bar,
      openClass: "bar--open",
      onToggle: (open) => states.push(open),
    });

    assert.equal(btn?.hidden, false);
    btn?.click();
    assert.equal(ctrl.isOpen(), true);
    assert.equal(btn?.getAttribute("aria-expanded"), "true");
    assert.equal(bar?.classList.contains("bar--open"), true);

    btn?.click();
    assert.equal(ctrl.isOpen(), false);
    assert.equal(btn?.getAttribute("aria-expanded"), "false");
    assert.equal(bar?.classList.contains("bar--open"), false);
    assert.deepEqual(states, [true, false]);

    // Re-open, then hide all controls and sync()
    btn?.click();
    assert.equal(ctrl.isOpen(), true);
    if (action) action.hidden = true;
    assert.equal(ctrl.sync(), false);
    assert.equal(btn?.hidden, true);
    assert.equal(btn?.getAttribute("aria-expanded"), "false");
    assert.equal(bar?.classList.contains("bar--open"), false);
    assert.equal(ctrl.isOpen(), false);
  } finally {
    dom.cleanup();
  }
});
