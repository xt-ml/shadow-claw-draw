import test from "node:test";
import assert from "node:assert/strict";
import { installMockDom, MockEvent } from "../../../test/helpers/mock-dom.mjs";
import { scdraw } from "../shadow-claw-draw-engine/scdraw.js";
import { ShadowClawDrawTimeline } from "./shadow-claw-draw-timeline.js";

test("DOM: ShadowClawDrawTimeline transport, frame CRUD, tween, optimize, trim, drag/drop, and keyboard nav", async () => {
  const dom = installMockDom();
  try {
    scdraw.newAnimationDocument({ mode: "vector", width: 200, height: 150 });
    scdraw.dispatchVectorCommand({
      type: "add_element",
      element: { type: "rect", x: 10, y: 10, width: 30, height: 30 },
    });
    const el = dom.mount(ShadowClawDrawTimeline, {
      tagName: "shadow-claw-draw-timeline",
    });
    const sr = el.shadowRoot;

    sr.getElementById("scdraw-tl-add-frame")?.click();
    sr.getElementById("scdraw-tl-dup-frame")?.click();
    assert.ok(scdraw.animationDoc.get().frames.length >= 3);

    sr.getElementById("scdraw-tl-first")?.click();
    sr.getElementById("scdraw-tl-next")?.click();
    sr.getElementById("scdraw-tl-prev")?.click();
    sr.getElementById("scdraw-tl-last")?.click();
    sr.getElementById("scdraw-tl-play")?.click();
    sr.getElementById("scdraw-tl-play")?.click();
    sr.getElementById("scdraw-tl-onion")?.click();

    const fps = sr.getElementById("scdraw-tl-fps");
    if (fps) {
      fps.value = "24";
      fps.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const speed = sr.getElementById("scdraw-tl-speed");
    if (speed) {
      speed.value = "2";
      speed.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }
    const loopMode = sr.getElementById("scdraw-tl-loop-mode");
    if (loopMode) {
      loopMode.value = "pingpong";
      loopMode.dispatchEvent(new MockEvent("change", { bubbles: true }));
    }

    // Trim range + apply
    const trimStart = sr.getElementById("scdraw-tl-trim-start");
    const trimEnd = sr.getElementById("scdraw-tl-trim-end");
    if (trimStart) {
      trimStart.value = "0";
      trimStart.dispatchEvent(new MockEvent("input", { bubbles: true }));
    }
    if (trimEnd) {
      trimEnd.value = "1";
      trimEnd.dispatchEvent(new MockEvent("input", { bubbles: true }));
    }
    sr.getElementById("scdraw-tl-trim-apply")?.click();

    // Tween + reverse + pingpong
    sr.getElementById("scdraw-tl-add-frame")?.click();
    sr.getElementById("scdraw-tl-tween")?.click();
    sr.getElementById("scdraw-tl-reverse")?.click();
    sr.getElementById("scdraw-tl-pingpong")?.click();

    // Frame card interactions (click, delay change, keyboard, drag/drop)
    await Promise.resolve();
    el._syncUI(
      scdraw.animationDoc.get(),
      scdraw.activeFrameIndex.get(),
      scdraw.isPlaying.get(),
    );
    const cards = sr.querySelectorAll("[data-frame-index]");
    if (cards.length >= 2) {
      cards[0].click();
      const delayIn = cards[0].querySelector("input");
      if (delayIn) {
        delayIn.click();
        delayIn.value = "120";
        delayIn.dispatchEvent(new MockEvent("change", { bubbles: true }));
      }
      cards[0].dispatchEvent(
        new MockEvent("keydown", {
          key: "ArrowRight",
          altKey: true,
          bubbles: true,
        }),
      );
      cards[1].dispatchEvent(
        new MockEvent("keydown", {
          key: "ArrowLeft",
          altKey: true,
          bubbles: true,
        }),
      );
      cards[0].dispatchEvent(
        new MockEvent("keydown", { key: "ArrowRight", bubbles: true }),
      );
      cards[1].dispatchEvent(
        new MockEvent("keydown", { key: "ArrowLeft", bubbles: true }),
      );
      cards[0].dispatchEvent(new MockEvent("dragstart", { bubbles: true }));
      cards[1].dispatchEvent(
        new MockEvent("dragover", { bubbles: true, cancelable: true }),
      );
      cards[1].dispatchEvent(
        new MockEvent("drop", { bubbles: true, cancelable: true }),
      );
    }

    sr.getElementById("scdraw-tl-del-frame")?.click();

    // Bitmap animation optimize/unoptimize
    scdraw.newAnimationDocument({ mode: "bitmap", width: 16, height: 16 });
    scdraw.dispatchAnimationCommand({ type: "add_frame" });
    el._syncUI(scdraw.animationDoc.get(), scdraw.activeFrameIndex.get(), false);
    sr.getElementById("scdraw-tl-optimize")?.click();
    sr.getElementById("scdraw-tl-unoptimize")?.click();

    el.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawTimeline: card interactions, keyboard reordering, drag-drop, and vector-mode error catches", async () => {
  const dom = installMockDom();
  try {
    scdraw.newAnimationDocument({ mode: "vector", width: 100, height: 80 });
    scdraw.dispatchAnimationCommand({ type: "add_frame" });
    scdraw.dispatchAnimationCommand({ type: "add_frame" });
    const tl = dom.mount(ShadowClawDrawTimeline, {
      tagName: "shadow-claw-draw-timeline",
    });
    const sr = tl.shadowRoot;

    // Trigger optimize/unoptimize in vector mode (catches error branch)
    sr.getElementById("scdraw-tl-optimize")?.click();
    sr.getElementById("scdraw-tl-unoptimize")?.click();

    // Frame cards via .scdraw-tl__card
    const cards = sr.querySelectorAll(".scdraw-tl__card");
    if (cards.length >= 2) {
      cards[0].click();
      cards[1].click();
      const delayIn = cards[0].querySelector(".scdraw-tl__delay");
      if (delayIn) {
        delayIn.click();
        delayIn.value = "150";
        delayIn.dispatchEvent(new MockEvent("change", { bubbles: true }));
      }
      cards[0].dispatchEvent(
        new MockEvent("keydown", {
          key: "ArrowRight",
          altKey: true,
          bubbles: true,
        }),
      );
      cards[1].dispatchEvent(
        new MockEvent("keydown", {
          key: "ArrowLeft",
          altKey: true,
          bubbles: true,
        }),
      );
      cards[0].dispatchEvent(
        new MockEvent("keydown", { key: "Enter", bubbles: true }),
      );
      cards[0].dispatchEvent(
        new MockEvent("keydown", { key: "Delete", bubbles: true }),
      );
      cards[0].dispatchEvent(new MockEvent("dragstart", { bubbles: true }));
      cards[1].dispatchEvent(
        new MockEvent("dragover", { bubbles: true, cancelable: true }),
      );
      cards[1].dispatchEvent(
        new MockEvent("drop", { bubbles: true, cancelable: true }),
      );
    }
    tl.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawTimeline: renders playing/trimmed/sparse frames and handles empty numeric inputs", () => {
  const dom = installMockDom();
  try {
    // Timeline: playing=true, trimmed frames, sparse frame, empty inputs
    scdraw.newAnimationDocument({ mode: "vector", width: 100, height: 80 });
    scdraw.dispatchAnimationCommand({ type: "add_frame" });
    scdraw.dispatchAnimationCommand({ type: "add_frame" });
    scdraw.dispatchAnimationCommand({
      type: "set_trim_range",
      trimStart: 1,
      trimEnd: 1,
    });
    const tl = dom.mount(ShadowClawDrawTimeline, {
      tagName: "shadow-claw-draw-timeline",
    });
    tl._syncUI(scdraw.animationDoc.get(), 1, true);
    tl._syncUI(
      { frames: [{ id: "f1" }], mode: "vector", width: 100, height: 80 },
      0,
      false,
    );
    for (const [id, ev] of [
      ["scdraw-tl-fps", "change"],
      ["scdraw-tl-speed", "change"],
      ["scdraw-tl-trim-start", "input"],
      ["scdraw-tl-trim-end", "input"],
    ]) {
      const inp = tl.shadowRoot.getElementById(id);
      if (inp) {
        inp.value = "";
        inp.dispatchEvent(new MockEvent(ev, { bubbles: true }));
      }
    }
    tl.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});

test("ShadowClawDrawTimeline: renders bitmap thumbnails and guards tween/delete on single-frame doc", () => {
  const dom = installMockDom();
  try {
    scdraw.newAnimationDocument({
      mode: "bitmap",
      width: 16,
      height: 16,
      background: "#ffffff",
    });
    const tl = dom.mount(ShadowClawDrawTimeline, {
      tagName: "shadow-claw-draw-timeline",
    });
    tl._syncUI(scdraw.animationDoc.get(), 0, false);
    tl.shadowRoot.getElementById("scdraw-tl-tween")?.click(); // count < 2 guard
    tl.shadowRoot.getElementById("scdraw-tl-del-frame")?.click(); // 1-frame guard
    tl.disconnectedCallback();
  } finally {
    dom.cleanup();
  }
});
