import test from "node:test";
import assert from "node:assert/strict";
import { installMockDom, MockEvent } from "../../test/helpers/mock-dom.mjs";
import { openDrawFileFromUrl } from "./shadow-claw-draw-url-file.js";
import { scdraw } from "./shadow-claw-draw-engine/scdraw.js";

test("openDrawFileFromUrl prompts before loading and loads SVG on confirm", async () => {
  globalThis.__scdrawHandledUrlFile = null;
  const origConfirm = globalThis.window?.confirm;
  const origWindow = globalThis.window;

  let confirmPromptText = "";
  globalThis.window = {
    confirm(msg) {
      confirmPromptText = msg;
      return true;
    },
    location: {
      href: "https://xt-ml.github.io/shadow-claw-draw/#file=abc&name=test.svg",
    },
  };

  try {
    const workbench = { isConnected: true, shadowRoot: null };
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect x="10" y="10" width="30" height="30" fill="#ff0000" /></svg>';

    const loaded = await openDrawFileFromUrl(
      workbench,
      { name: "test.svg", content: svg },
      { studioLabel: "Vector Studio" },
    );

    assert.equal(loaded, true);
    assert.match(confirmPromptText, /Load File from URL/);
    assert.match(confirmPromptText, /test\.svg/);
    assert.match(confirmPromptText, /Vector Studio/);
    assert.equal(scdraw.getStatus().vector.elementCount > 0, true);
  } finally {
    if (origWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = origWindow;
      if (origConfirm !== undefined) globalThis.window.confirm = origConfirm;
    }
    globalThis.__scdrawHandledUrlFile = null;
  }
});

test("openDrawFileFromUrl does not replace document when user cancels", async () => {
  globalThis.__scdrawHandledUrlFile = null;
  const origWindow = globalThis.window;

  scdraw.newVectorDocument({ name: "Keep Me", width: 320, height: 240 });

  globalThis.window = {
    confirm() {
      return false;
    },
    location: {
      href: "https://xt-ml.github.io/shadow-claw-draw/#file=abc&name=other.svg",
    },
  };

  try {
    const workbench = { isConnected: true, shadowRoot: null };
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><circle cx="50" cy="50" r="20" /></svg>';

    const loaded = await openDrawFileFromUrl(
      workbench,
      { name: "other.svg", content: svg },
      { studioLabel: "Vector Studio" },
    );

    assert.equal(loaded, false);
    assert.equal(scdraw.vectorDoc.get().name, "Keep Me");
    assert.equal(scdraw.vectorDoc.get().width, 320);
  } finally {
    if (origWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = origWindow;
    }
    globalThis.__scdrawHandledUrlFile = null;
  }
});

test("openDrawFileFromUrl imports animated SVG into Animation Studio frames when studioLabel is Animation Studio", async () => {
  globalThis.__scdrawHandledUrlFile = null;
  const origWindow = globalThis.window;

  scdraw.newVectorDocument({
    name: "Untouched Vector",
    width: 200,
    height: 200,
  });
  globalThis.window = {
    confirm() {
      return true;
    },
    location: {
      href: "https://xt-ml.github.io/shadow-claw-draw/main/animation/#file=abc&name=anim.svg",
    },
  };

  try {
    const { serializeAnimatedVectorDocumentToSvg } =
      await import("./shadow-claw-draw-anim-svg/serialize-animated-vector-document-to-svg.js");
    const { createAnimationDocument } =
      await import("./shadow-claw-draw-animation/create-animation-document.js");
    const { applyAnimationCommand } =
      await import("./shadow-claw-draw-animation/apply-animation-command.js");
    const { normalizeVectorElement } =
      await import("./shadow-claw-draw-vector/normalize-vector-element.js");

    let sampleAnim = createAnimationDocument({
      mode: "vector",
      width: 120,
      height: 80,
      fps: 10,
      name: "Bounce",
    });
    sampleAnim.frames[0].doc.layers[0].items = [
      normalizeVectorElement({
        id: "ball",
        type: "circle",
        cx: 30,
        cy: 40,
        r: 10,
        fill: "#ff0000",
      }),
    ];
    sampleAnim = applyAnimationCommand(sampleAnim, {
      type: "duplicate_frame",
      frameIndex: 0,
    }).doc;

    const workbench = { isConnected: true, shadowRoot: null };
    const animSvg = serializeAnimatedVectorDocumentToSvg(sampleAnim, {
      engine: "smil",
      interpolate: false,
    });

    const loaded = await openDrawFileFromUrl(
      workbench,
      { name: "anim.svg", content: animSvg },
      { studioLabel: "Animation Studio" },
    );

    assert.equal(loaded, true);
    const anim = scdraw.animationDoc.get();
    assert.equal(anim.mode, "vector");
    assert.equal(anim.width, 120);
    assert.equal(anim.height, 80);
    assert.equal(anim.frames.length, 2);
  } finally {
    if (origWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = origWindow;
    }
    globalThis.__scdrawHandledUrlFile = null;
  }
});

test("URL File: openDrawFileFromUrl dialog confirm, cancel, animation SVG, and error paths", async () => {
  const dom = installMockDom();
  const prevHandled = globalThis.__scdrawHandledUrlFile;
  try {
    delete globalThis.__scdrawHandledUrlFile;
    // Empty payload
    assert.equal(await openDrawFileFromUrl(null, null), false);

    // Workbench with shadowRoot + custom dialog mock
    const host = dom.document.createElement("div");
    const sr = host.attachShadow({ mode: "open" });
    dom.document.body.appendChild(host);

    // Override createElement to give shadow-claw-dialog a .dialog property and showModal/close
    const origCreate = dom.document.createElement.bind(dom.document);
    dom.document.createElement = (tag) => {
      const el = origCreate(tag);
      if (tag === "shadow-claw-dialog") {
        el.dialog = origCreate("dialog");
        el.dialog.returnValue = "";
        el.showModal = () => {
          queueMicrotask(() => {
            const btn = sr.getElementById("scdraw-url-file-confirm");
            btn?.click();
          });
        };
      }
      return el;
    };

    const ok1 = await openDrawFileFromUrl(
      host,
      {
        name: "demo.svg",
        content:
          '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect x="1" y="1" width="10" height="10"/></svg>',
      },
      { studioLabel: "Animation Studio" },
    );
    assert.equal(ok1, true);

    // Duplicate handled content returns false
    const dup = await openDrawFileFromUrl(host, {
      name: "demo.svg",
      content:
        '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect x="1" y="1" width="10" height="10"/></svg>',
    });
    assert.equal(dup, false);

    // Cancel path
    const dlg = sr.getElementById("scdraw-url-file-dialog");
    dlg.showModal = () => {
      queueMicrotask(() => {
        const btn = sr.getElementById("scdraw-url-file-cancel");
        btn?.click();
      });
    };
    const cancelled = await openDrawFileFromUrl(host, {
      name: "other.svg",
      content: '<svg width="50" height="50"></svg>',
    });
    assert.equal(cancelled, false);
    assert.ok(scdraw);
  } finally {
    if (prevHandled === undefined) delete globalThis.__scdrawHandledUrlFile;
    else globalThis.__scdrawHandledUrlFile = prevHandled;
    dom.cleanup();
  }
});

test("openDrawFileFromUrl handles re-entry, disconnected host, window.confirm fallback, and showModal throws", async () => {
  const dom = installMockDom();
  try {
    // Re-entry guard & disconnected host
    assert.equal(
      await openDrawFileFromUrl(
        { _checkingFileUrlParam: true },
        { content: "<svg/>" },
      ),
      false,
    );
    assert.equal(
      await openDrawFileFromUrl({ isConnected: false }, { content: "<svg/>" }),
      false,
    );

    // window.confirm fallback when no shadowRoot
    dom.window.confirm = () => false;
    assert.equal(
      await openDrawFileFromUrl(
        { isConnected: true },
        { content: "<svg width='10' height='10'></svg>" },
      ),
      false,
    );
    delete dom.window.confirm;
    assert.equal(
      await openDrawFileFromUrl(
        { isConnected: true },
        { content: "<svg width='11' height='11'></svg>" },
      ),
      false,
    );

    // showModal throw branch + nativeDialog.close fallback
    const host = dom.document.createElement("div");
    const sr = host.attachShadow({ mode: "open" });
    dom.document.body.appendChild(host);
    const origCreate = dom.document.createElement.bind(dom.document);
    dom.document.createElement = (tag) => {
      const el = origCreate(tag);
      if (tag === "shadow-claw-dialog") {
        el.dialog = origCreate("dialog");
        el.dialog.returnValue = "";
        el.showModal = () => {
          throw new Error("modal blocked");
        };
      }
      return el;
    };
    const origConsoleError = console.error;
    console.error = () => {};
    try {
      assert.equal(
        await openDrawFileFromUrl(host, {
          content: "<svg width='12' height='12'></svg>",
        }),
        false,
      );
    } finally {
      console.error = origConsoleError;
      dom.document.createElement = origCreate;
    }
  } finally {
    dom.cleanup();
  }
});

test("openDrawFileFromUrl handles close event when wrapper lacks close()", async () => {
  const dom = installMockDom();
  const prevHandled = globalThis.__scdrawHandledUrlFile;
  try {
    const origCreate = dom.document.createElement.bind(dom.document);
    const uHost = origCreate("div");
    const uSr = uHost.attachShadow({ mode: "open" });
    dom.document.body.appendChild(uHost);
    dom.document.createElement = (tag) => {
      const el = origCreate(tag);
      if (tag === "shadow-claw-dialog") {
        el.dialog = origCreate("dialog");
        el.dialog.returnValue = "confirm";
        el.close = undefined;
        el.showModal = () => {
          queueMicrotask(() => {
            el.dialog.dispatchEvent(new MockEvent("close", { bubbles: false }));
          });
        };
      }
      return el;
    };
    delete globalThis.__scdrawHandledUrlFile;
    const okUrl = await openDrawFileFromUrl(
      uHost,
      {
        content:
          '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"></svg>',
      },
      { studioLabel: "Animation Studio" },
    );
    assert.equal(okUrl, true);
    dom.document.createElement = origCreate;
  } finally {
    if (prevHandled === undefined) delete globalThis.__scdrawHandledUrlFile;
    else globalThis.__scdrawHandledUrlFile = prevHandled;
    dom.cleanup();
  }
});
