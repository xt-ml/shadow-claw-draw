import test from "node:test";
import assert from "node:assert/strict";
import { installPageSwipeGuard } from "./install-page-swipe-guard.js";
import { resolveWorkbenchFullscreenState } from "./resolve-workbench-fullscreen-state.js";
import { setupWorkbenchFullscreen } from "./setup-workbench-fullscreen.js";

test("Page swipe guard: ref-counts ancestor data-no-swipe and data-no-nav and restores on cleanup", () => {
  const makeNode = (selector) => {
    const attrs = new Map();
    return {
      _selector: selector,
      _closestMap: {},
      setAttribute(k, v) {
        attrs.set(k, String(v));
      },
      getAttribute(k) {
        return attrs.has(k) ? attrs.get(k) : null;
      },
      removeAttribute(k) {
        attrs.delete(k);
      },
      closest(sel) {
        return this._closestMap[sel] || null;
      },
    };
  };

  const viewer = makeNode(".pages__viewer");
  const rendered = makeNode(".pages__rendered");
  const pageWrapper = makeNode(".scdraw-workbench-page");
  const host1 = makeNode("shadow-claw-draw-vector-workbench");
  const host2 = makeNode("shadow-claw-draw-bitmap-workbench");

  for (const host of [host1, host2]) {
    host._closestMap = {
      ".scdraw-workbench-page": pageWrapper,
      ".pages__rendered": rendered,
      ".pages__viewer": viewer,
    };
  }

  const cleanup1 = installPageSwipeGuard(host1);
  for (const el of [host1, pageWrapper, rendered, viewer]) {
    assert.equal(el.getAttribute("data-no-swipe"), "true");
    assert.equal(el.getAttribute("data-no-nav"), "true");
  }

  // Simulate overlapping transition from Vector -> Bitmap workbench
  const cleanup2 = installPageSwipeGuard(host2);
  cleanup1();
  // Cleanup1 must NOT strip attributes while host2 guard is active
  assert.equal(rendered.getAttribute("data-no-swipe"), "true");
  assert.equal(viewer.getAttribute("data-no-swipe"), "true");
  assert.equal(rendered.getAttribute("data-no-nav"), "true");
  assert.equal(viewer.getAttribute("data-no-nav"), "true");

  // Idempotent duplicate cleanup call must not underflow
  cleanup1();
  assert.equal(viewer.getAttribute("data-no-swipe"), "true");

  // Cleanup2 restores shared ancestors once no studio is mounted
  cleanup2();
  assert.equal(rendered.getAttribute("data-no-swipe"), null);
  assert.equal(rendered.getAttribute("data-no-nav"), null);
  assert.equal(viewer.getAttribute("data-no-swipe"), null);
  assert.equal(viewer.getAttribute("data-no-nav"), null);
  assert.equal(pageWrapper.getAttribute("data-no-swipe"), null);

  // Pre-existing attributes must be preserved rather than deleted
  viewer.setAttribute("data-no-swipe", "preexisting");
  const cleanup3 = installPageSwipeGuard(host1);
  assert.equal(viewer.getAttribute("data-no-swipe"), "true");
  cleanup3();
  assert.equal(viewer.getAttribute("data-no-swipe"), "preexisting");
});

test("resolveWorkbenchFullscreenState resolves ARIA, labels, title, and host class cleanly", () => {
  const off = resolveWorkbenchFullscreenState(false, {
    studioName: "Vector Studio",
  });
  assert.equal(off.isFullscreen, false);
  assert.equal(off.ariaPressed, "false");
  assert.equal(off.ariaLabel, "Enter full screen mode");
  assert.equal(off.btnText, "Full Screen");
  assert.equal(off.btnIcon, "⛶");
  assert.equal(off.hostClass, "");
  assert.match(off.title, /Vector Studio/);

  const on = resolveWorkbenchFullscreenState(true, {
    studioName: "Bitmap Studio",
  });
  assert.equal(on.isFullscreen, true);
  assert.equal(on.ariaPressed, "true");
  assert.equal(on.ariaLabel, "Exit full screen mode");
  assert.equal(on.btnText, "Exit Full Screen");
  assert.equal(on.btnIcon, "✕");
  assert.equal(on.hostClass, "scdraw-workbench--fullscreen");
  assert.match(on.title, /Exit full screen mode/i);
});

test("setupWorkbenchFullscreen manages native fullscreen, Escape order, fallback CSS, and clean dispose", async () => {
  const makeClassList = () => {
    const set = new Set();
    return {
      add: (c) => set.add(c),
      remove: (c) => set.delete(c),
      toggle: (c, force) => {
        if (force === undefined) {
          if (set.has(c)) set.delete(c);
          else set.add(c);
        } else if (force) {
          set.add(c);
        } else {
          set.delete(c);
        }
        return set.has(c);
      },
      contains: (c) => set.has(c),
    };
  };

  let requestCalls = 0;
  let exitCalls = 0;
  const workbenchEl = { classList: makeClassList() };
  const pageEl = {
    classList: makeClassList(),
    requestFullscreen: async () => {
      requestCalls += 1;
    },
  };

  let labelText = "Full Screen";
  const labelEl = {
    set textContent(v) {
      labelText = String(v);
    },
    get textContent() {
      return labelText;
    },
  };
  const btnListeners = {};
  const btnAttrs = {};
  const fullscreenBtn = {
    classList: makeClassList(),
    title: "",
    setAttribute: (k, v) => {
      btnAttrs[k] = String(v);
    },
    getAttribute: (k) => btnAttrs[k],
    querySelector: (sel) => (sel.includes("fullscreen-label") ? labelEl : null),
    addEventListener: (t, fn) => {
      btnListeners[t] = fn;
    },
    removeEventListener: (t, fn) => {
      if (btnListeners[t] === fn) delete btnListeners[t];
    },
  };

  const windowListeners = {};
  const docListeners = {};
  const mockWindow = {
    addEventListener: (t, fn) => {
      windowListeners[t] = fn;
    },
    removeEventListener: (t, fn) => {
      if (windowListeners[t] === fn) delete windowListeners[t];
    },
  };
  const mockDoc = {
    fullscreenElement: null,
    addEventListener: (t, fn) => {
      docListeners[t] = fn;
    },
    removeEventListener: (t, fn) => {
      if (docListeners[t] === fn) delete docListeners[t];
    },
    exitFullscreen: async () => {
      exitCalls += 1;
    },
  };

  let currentState = true;
  const ctrl = setupWorkbenchFullscreen({
    workbenchEl,
    fullscreenBtn,
    pageEl,
    studioName: "Vector Studio",
    windowObj: mockWindow,
    documentObj: mockDoc,
    onStateChange: (active) => {
      currentState = active;
    },
  });

  // Initial UI state
  assert.equal(currentState, false);
  assert.equal(ctrl.isFullscreen(), false);
  assert.equal(btnAttrs["aria-pressed"], "false");
  assert.equal(btnAttrs["aria-label"], "Enter full screen mode");
  assert.equal(labelText, "Full Screen");
  assert.equal(
    workbenchEl.classList.contains("scdraw-workbench--fullscreen"),
    false,
  );

  // Toggle ON via click
  btnListeners.click({ preventDefault() {}, stopPropagation() {} });
  assert.equal(ctrl.isFullscreen(), true);
  assert.equal(currentState, true);
  assert.equal(requestCalls, 1);
  assert.equal(
    workbenchEl.classList.contains("scdraw-workbench--fullscreen"),
    true,
  );
  assert.equal(
    pageEl.classList.contains("scdraw-workbench-page--fullscreen"),
    true,
  );
  assert.equal(fullscreenBtn.classList.contains("scdraw-btn--active"), true);
  assert.equal(btnAttrs["aria-pressed"], "true");
  assert.equal(btnAttrs["aria-label"], "Exit full screen mode");
  assert.equal(labelText, "Exit Full Screen");

  // Escape with defaultPrevented=true must NOT exit fullscreen
  windowListeners.keydown({
    key: "Escape",
    defaultPrevented: true,
    preventDefault() {},
  });
  assert.equal(ctrl.isFullscreen(), true);

  // Escape with defaultPrevented=false exits fullscreen
  mockDoc.fullscreenElement = pageEl;
  let escapePrevented = false;
  windowListeners.keydown({
    key: "Escape",
    defaultPrevented: false,
    preventDefault() {
      escapePrevented = true;
    },
  });
  assert.equal(escapePrevented, true);
  assert.equal(ctrl.isFullscreen(), false);
  assert.equal(exitCalls, 1);
  assert.equal(
    workbenchEl.classList.contains("scdraw-workbench--fullscreen"),
    false,
  );
  assert.equal(
    pageEl.classList.contains("scdraw-workbench-page--fullscreen"),
    false,
  );
  assert.equal(btnAttrs["aria-pressed"], "false");
  assert.equal(labelText, "Full Screen");

  // Native fullscreenchange sync ON then OFF
  mockDoc.fullscreenElement = pageEl;
  docListeners.fullscreenchange();
  assert.equal(ctrl.isFullscreen(), true);
  assert.equal(btnAttrs["aria-pressed"], "true");

  mockDoc.fullscreenElement = null;
  docListeners.fullscreenchange();
  assert.equal(ctrl.isFullscreen(), false);
  assert.equal(btnAttrs["aria-pressed"], "false");

  // Graceful fallback when requestFullscreen rejects
  const rejectingPage = {
    classList: makeClassList(),
    requestFullscreen: () => Promise.reject(new Error("Fullscreen denied")),
  };
  const fallbackWb = { classList: makeClassList() };
  const fallbackCtrl = setupWorkbenchFullscreen({
    workbenchEl: fallbackWb,
    pageEl: rejectingPage,
    windowObj: null,
    documentObj: {
      fullscreenElement: null,
      addEventListener() {},
      removeEventListener() {},
    },
  });
  fallbackCtrl.toggle();
  await Promise.resolve();
  assert.equal(fallbackCtrl.isFullscreen(), true);
  assert.equal(
    fallbackWb.classList.contains("scdraw-workbench--fullscreen"),
    true,
  );
  assert.equal(
    rejectingPage.classList.contains("scdraw-workbench-page--fullscreen"),
    true,
  );
  fallbackCtrl.dispose();
  assert.equal(
    fallbackWb.classList.contains("scdraw-workbench--fullscreen"),
    false,
  );
  assert.equal(
    rejectingPage.classList.contains("scdraw-workbench-page--fullscreen"),
    false,
  );

  // Neutralizes enclosing ShadowClaw .page transform containing block and restores on exit & dispose
  const hostPageStyles = new Map([
    ["transform", { value: "translateY(0px)", priority: "" }],
  ]);
  const enclosingHostPage = {
    classList: makeClassList(),
    parentElement: null,
    getRootNode: () => null,
    style: {
      getPropertyValue: (prop) => hostPageStyles.get(prop)?.value || "",
      getPropertyPriority: (prop) => hostPageStyles.get(prop)?.priority || "",
      setProperty: (prop, val, prio = "") => {
        hostPageStyles.set(prop, { value: String(val), priority: prio });
      },
      removeProperty: (prop) => {
        hostPageStyles.delete(prop);
      },
    },
  };
  enclosingHostPage.classList.add("page");
  enclosingHostPage.classList.add("active");
  const mockPagesEl = {
    parentElement: enclosingHostPage,
    getRootNode: () => null,
  };
  const mockShadowDiv = {
    parentElement: null,
    getRootNode: () => ({ host: mockPagesEl }),
  };
  const mockWrapper = {
    classList: makeClassList(),
    parentElement: mockShadowDiv,
  };
  const mockWb = { classList: makeClassList(), parentElement: mockWrapper };

  const ancestorCtrl = setupWorkbenchFullscreen({
    workbenchEl: mockWb,
    pageEl: mockWrapper,
    windowObj: null,
    documentObj: null,
  });
  ancestorCtrl.toggle(true);
  assert.deepEqual(hostPageStyles.get("transform"), {
    value: "none",
    priority: "important",
  });
  ancestorCtrl.toggle(false);
  assert.deepEqual(hostPageStyles.get("transform"), {
    value: "translateY(0px)",
    priority: "",
  });

  // Also test empty initial transform removal on dispose()
  hostPageStyles.delete("transform");
  ancestorCtrl.toggle(true);
  assert.deepEqual(hostPageStyles.get("transform"), {
    value: "none",
    priority: "important",
  });
  ancestorCtrl.dispose();
  assert.equal(hostPageStyles.has("transform"), false);

  // Dispose removes all listeners and cleans classes when active
  ctrl.toggle(true);
  assert.equal(
    workbenchEl.classList.contains("scdraw-workbench--fullscreen"),
    true,
  );
  ctrl.dispose();
  assert.equal(
    workbenchEl.classList.contains("scdraw-workbench--fullscreen"),
    false,
  );
  assert.equal(
    pageEl.classList.contains("scdraw-workbench-page--fullscreen"),
    false,
  );
  assert.equal(Object.keys(btnListeners).length, 0);
  assert.equal(Object.keys(windowListeners).length, 0);
  assert.equal(Object.keys(docListeners).length, 0);
});
