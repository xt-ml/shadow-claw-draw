import test from "node:test";
import assert from "node:assert/strict";
import { encodeGif } from "./encode-gif.js";
import { decodeGif } from "./decode-gif.js";

function makeFrame(w, h, r, g, b, a = 255) {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < out.length; i += 4) {
    out[i] = r;
    out[i + 1] = g;
    out[i + 2] = b;
    out[i + 3] = a;
  }
  return out;
}

function paintBox(rgba, cw, x, y, w, h, r, g, b, a = 255) {
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) {
      const i = (py * cw + px) * 4;
      rgba[i] = r;
      rgba[i + 1] = g;
      rgba[i + 2] = b;
      rgba[i + 3] = a;
    }
  }
}

test("GIF Codec: encodeGif produces valid GIF89a bytes and round-trips through decodeGif", () => {
  const w = 16;
  const h = 16;
  const f0 = makeFrame(w, h, 15, 23, 42, 255);
  paintBox(f0, w, 2, 2, 6, 6, 56, 189, 248, 255);
  const f1 = makeFrame(w, h, 15, 23, 42, 255);
  paintBox(f1, w, 6, 6, 6, 6, 245, 158, 11, 255);

  const bytes = encodeGif({
    width: w,
    height: h,
    loopCount: 3,
    maxColors: 16,
    dither: "none",
    optimizeDelta: true,
    frames: [
      { rgba: f0, delayMs: 100 },
      { rgba: f1, delayMs: 150 },
    ],
  });

  assert.ok(bytes instanceof Uint8Array);
  assert.equal(String.fromCharCode(...bytes.slice(0, 6)), "GIF89a");
  assert.equal(bytes[bytes.length - 1], 0x3b); // GIF trailer

  const decoded = decodeGif(bytes);
  assert.equal(decoded.width, w);
  assert.equal(decoded.height, h);
  assert.equal(decoded.loopCount, 3);
  assert.equal(decoded.frames.length, 2);
  assert.equal(decoded.frames[0].delayMs, 100);
  assert.equal(decoded.frames[1].delayMs, 150);

  // Verify frame 0 cyan box pixel (3,3) and frame 1 amber box pixel (8,8)
  const p0 = (3 * w + 3) * 4;
  assert.ok(decoded.frames[0].rgba[p0 + 2] > 200);
  const p1 = (8 * w + 8) * 4;
  assert.ok(decoded.frames[1].rgba[p1] > 200);
});

test("GIF Codec: preserves transparent pixels and opaque->transparent transitions", () => {
  const w = 10;
  const h = 10;
  const f0 = makeFrame(w, h, 0, 0, 0, 0);
  paintBox(f0, w, 2, 2, 4, 4, 220, 40, 40, 255);
  const f1 = makeFrame(w, h, 0, 0, 0, 0);
  paintBox(f1, w, 5, 5, 4, 4, 40, 220, 40, 255);

  const bytes = encodeGif({
    width: w,
    height: h,
    loopCount: 0,
    maxColors: 16,
    dither: "none",
    optimizeDelta: true,
    frames: [
      { rgba: f0, delayMs: 80 },
      { rgba: f1, delayMs: 80 },
    ],
  });

  const decoded = decodeGif(bytes);
  assert.equal(decoded.loopCount, 0);
  assert.equal(decoded.frames.length, 2);
  // Corner (0,0) transparent in both frames
  assert.equal(decoded.frames[0].rgba[3], 0);
  assert.equal(decoded.frames[1].rgba[3], 0);
  // (2,2) was opaque red in f0 and must be transparent in f1
  const idx = (2 * w + 2) * 4;
  assert.equal(decoded.frames[0].rgba[idx + 3], 255);
  assert.equal(decoded.frames[1].rgba[idx + 3], 0);
});

test("GIF Codec: encodes multi-frame delta-optimized Bayer GIF with transparency", () => {
  const w = 16,
    h = 16;
  const f1 = new Uint8ClampedArray(w * h * 4);
  const f2 = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    f1[i * 4] = (i * 7) % 256;
    f1[i * 4 + 1] = (i * 13) % 256;
    f1[i * 4 + 2] = (i * 29) % 256;
    f1[i * 4 + 3] = i % 5 === 0 ? 0 : 255;
    f2[i * 4] = 255 - f1[i * 4];
    f2[i * 4 + 1] = f1[i * 4 + 1];
    f2[i * 4 + 2] = f1[i * 4 + 2];
    f2[i * 4 + 3] = 255;
  }
  const gifBytes = encodeGif({
    width: w,
    height: h,
    loopCount: 1,
    maxColors: 32,
    dither: "bayer",
    optimizeDelta: true,
    frames: [
      { rgba: f1, delayMs: 80 },
      { rgba: f2, delayMs: 100 },
    ],
  });
  const decoded = decodeGif(gifBytes);
  assert.equal(decoded.frames.length, 2);
});

test("GIF Codec: encodes 1-color Floyd-Steinberg frame and rejects invalid GIF bytes", () => {
  // GIF encode/decode with 1-color frame, no optimizeDelta, floyd-steinberg dither
  const w = 8,
    h = 8;
  const solid = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    solid[i * 4] = 100;
    solid[i * 4 + 3] = 255;
  }
  const gif1 = encodeGif({
    width: w,
    height: h,
    frames: [{ rgba: solid, delayMs: 60 }],
    maxColors: 4,
    dither: "floyd-steinberg",
    optimizeDelta: false,
  });
  assert.equal(decodeGif(gif1).frames.length, 1);
  assert.throws(
    () => decodeGif(new Uint8Array([0, 1, 2])),
    /GIF|header|invalid/i,
  );
});

test("GIF Codec: validates non-empty frames and supports none/floyd-steinberg-low-bleed dithers", () => {
  assert.throws(
    () => encodeGif({ width: 4, height: 4, frames: [] }),
    /at least one frame/i,
  );
  const solid = new Uint8ClampedArray(4 * 4 * 4).fill(255);
  assert.ok(
    encodeGif({
      width: 4,
      height: 4,
      loopCount: 0,
      maxColors: 2,
      dither: "none",
      optimizeDelta: false,
      frames: [{ rgba: solid, delayMs: 50 }],
    }).length > 0,
  );
  assert.ok(
    encodeGif({
      width: 4,
      height: 4,
      maxColors: 4,
      dither: "floyd-steinberg-low-bleed",
      optimizeDelta: true,
      frames: [
        { rgba: solid, delayMs: 50 },
        { rgba: solid, delayMs: 50 },
      ],
    }).length > 0,
  );
});

test("GIF Codec: flushes LZW 255-byte sub-blocks on noisy 40x40 frame and rejects null input", () => {
  // Large 40x40 noisy frame triggers LZW sub-block flush (subBlock.length === 255) & hash probe wrap
  const w = 40,
    h = 40;
  const noisy = [];
  for (let i = 0; i < w * h; i++) {
    noisy.push((i * 37) % 256, (i * 73) % 256, (i * 109) % 256, 255);
  }
  const gif = encodeGif({
    width: w,
    height: h,
    maxColors: 64,
    optimizeDelta: false,
    frames: [{ rgba: noisy, disposal: "replace" }],
  });
  assert.ok(gif.length > 300);
  assert.throws(() => encodeGif(null), /at least one frame/i);
});

test("GIF Codec: decodeGif throws on invalid GIF signature", () => {
  assert.throws(
    () =>
      decodeGif(new Uint8Array([65, 66, 67, 68, 69, 70, 0, 0, 0, 0, 0, 0, 0])),
    /GIF|header|signature/i,
  );
});
