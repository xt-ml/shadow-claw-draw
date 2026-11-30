/**
 * .agents/scripts/shadow-claw-draw-gif-codec/encode-gif.js
 */

/**
 * @import {
 *   DisposalMode,
 *   GifEncodeOptions,
 *   OptimizedGifFrame,
 * } from "../types.js"
 */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { buildPalette } from "../shadow-claw-draw-quantize/build-palette.js";
import { quantizeFrameToIndexed } from "../shadow-claw-draw-quantize/quantize-frame-to-indexed.js";
import { optimizeAnimationFrames } from "../shadow-claw-draw-gif-optimize/optimize-animation-frames.js";

/**
 * Computes minimum bits-per-pixel required to address `colorCount` palette entries.
 * @param {number} colorCount
 * @returns {number}
 */
function colorsToBpp(colorCount) {
  let bpp = 1;
  while (1 << bpp < colorCount && bpp < 8) {
    bpp++;
  }
  return bpp;
}

/**
 * Resizable byte accumulator for constructing binary GIF streams.
 */
class ByteWriter {
  constructor() {
    /** @type {number[]} */
    this.chunks = [];
    this.length = 0;
  }
  /** @param {number} b */
  pushByte(b) {
    this.chunks.push(b & 0xff);
    this.length++;
  }
  /** @param {number} v */
  pushU16LE(v) {
    this.pushByte(v & 0xff);
    this.pushByte((v >> 8) & 0xff);
  }
  /** @param {string} str */
  pushAscii(str) {
    for (let i = 0; i < str.length; i++) {
      this.pushByte(str.charCodeAt(i));
    }
  }
  /** @param {ArrayLike<number>} arr */
  pushBytes(arr) {
    for (let i = 0; i < arr.length; i++) {
      this.pushByte(arr[i]);
    }
  }
  /** @returns {Uint8Array} */
  toUint8Array() {
    return new Uint8Array(this.chunks);
  }
}

/**
 * Compress palette indices into GIF LZW sub-blocks.
 * @param {Uint8Array} indices
 * @param {number} minCodeSize
 * @returns {{ initCodeSize: number, data: number[] }}
 */
function lzwEncode(indices, minCodeSize) {
  const initCodeSize = Math.max(2, minCodeSize);
  const clearCode = 1 << initCodeSize;
  const eoiCode = clearCode + 1;

  /** @type {number[]} */
  const outBytes = [];
  /** @type {number[]} */
  let subBlock = [];

  let bitBuf = 0;
  let bitCount = 0;

  const flushSubBlock = () => {
    if (subBlock.length > 0) {
      outBytes.push(subBlock.length);
      for (let i = 0; i < subBlock.length; i++) outBytes.push(subBlock[i]);
      subBlock = [];
    }
  };

  /**
   * @param {number} code
   * @param {number} width
   */
  const writeBits = (code, width) => {
    bitBuf |= code << bitCount;
    bitCount += width;
    while (bitCount >= 8) {
      subBlock.push(bitBuf & 0xff);
      if (subBlock.length === 255) flushSubBlock();
      bitBuf >>= 8;
      bitCount -= 8;
    }
  };

  let codeSize = initCodeSize + 1;
  let nextCode = eoiCode + 1;
  let maxCode = 1 << codeSize;
  // Open-addressed hash table for (prefix << 8 | k)
  const TABLE_SIZE = 5003;
  const keys = new Int32Array(TABLE_SIZE).fill(-1);
  const vals = new Int16Array(TABLE_SIZE);

  const resetTable = () => {
    keys.fill(-1);
    codeSize = initCodeSize + 1;
    nextCode = eoiCode + 1;
    maxCode = 1 << codeSize;
  };

  /**
   * @param {number} prefix
   * @param {number} k
   * @returns {{ found: true, slot: number, code: number } | { found: false, slot: number, key: number }}
   */
  const lookup = (prefix, k) => {
    const key = (prefix << 8) | k;
    let h = ((prefix << 4) ^ k) % TABLE_SIZE;
    if (h < 0) h += TABLE_SIZE;
    const step = h === 0 ? 1 : TABLE_SIZE - h;
    while (keys[h] !== -1) {
      if (keys[h] === key) return { found: true, slot: h, code: vals[h] };
      h -= step;
      if (h < 0) h += TABLE_SIZE;
    }
    return { found: false, slot: h, key };
  };

  writeBits(clearCode, codeSize);

  let prefix = indices.length > 0 ? indices[0] : 0;
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const hit = lookup(prefix, k);
    if (hit.found) {
      prefix = hit.code;
    } else {
      writeBits(prefix, codeSize);
      if (nextCode < 4096) {
        keys[hit.slot] = hit.key;
        vals[hit.slot] = nextCode++;
        if (nextCode > maxCode && codeSize < 12) {
          codeSize++;
          maxCode = 1 << codeSize;
        }
      } else {
        writeBits(clearCode, codeSize);
        resetTable();
      }
      prefix = k;
    }
  }

  if (indices.length > 0) {
    writeBits(prefix, codeSize);
  }
  writeBits(eoiCode, codeSize);

  if (bitCount > 0) {
    subBlock.push(bitBuf & 0xff);
  }
  flushSubBlock();
  outBytes.push(0); // Block terminator

  return { initCodeSize, data: outBytes };
}

/**
 * Encode an array of full-canvas RGBA frames into a GIF89a Uint8Array.
 * @param {GifEncodeOptions} [options]
 * @returns {Uint8Array}
 */
export function encodeGif(options) {
  const {
    width,
    height,
    frames,
    loopCount = 0,
    maxColors = 200,
    dither = "bayer",
    optimizeDelta = true,
    comment = "ShadowClaw Draw",
    onProgress,
  } = options || {};
  const w = clamp(Math.round(width ?? 0), 1, 65535);
  const h = clamp(Math.round(height ?? 0), 1, 65535);
  const inputFrames = Array.isArray(frames) ? frames : [];
  if (inputFrames.length === 0) {
    throw new Error("encodeGif requires at least one frame.");
  }

  /** @type {OptimizedGifFrame[]} */
  const workFrames =
    optimizeDelta && inputFrames.length > 1
      ? optimizeAnimationFrames(inputFrames, w, h)
      : inputFrames.map((f) => ({
          left: 0,
          top: 0,
          width: w,
          height: h,
          rgba:
            f.rgba instanceof Uint8ClampedArray
              ? f.rgba
              : new Uint8ClampedArray(f.rgba),
          delayMs: f.delayMs ?? 83,
          disposal: /** @type {DisposalMode} */ (
            typeof f.disposal === "string" ? f.disposal : "combine"
          ),
        }));

  const paletteInfo = buildPalette(workFrames, {
    maxColors,
    reserveTransparent: true,
  });

  const bpp = colorsToBpp(paletteInfo.colorCount);
  const gctSize = 1 << bpp;
  const writer = new ByteWriter();

  // Header
  writer.pushAscii("GIF89a");

  // Logical Screen Descriptor
  writer.pushU16LE(w);
  writer.pushU16LE(h);
  const packed = 0x80 | ((bpp - 1) << 4) | (bpp - 1);
  writer.pushByte(packed);
  writer.pushByte(
    paletteInfo.transparentIndex >= 0 ? paletteInfo.transparentIndex : 0,
  );
  writer.pushByte(0); // Pixel aspect ratio

  // Global Color Table
  for (let i = 0; i < gctSize; i++) {
    if (i < paletteInfo.colorCount) {
      writer.pushByte(paletteInfo.palette[i * 3]);
      writer.pushByte(paletteInfo.palette[i * 3 + 1]);
      writer.pushByte(paletteInfo.palette[i * 3 + 2]);
    } else {
      writer.pushByte(0);
      writer.pushByte(0);
      writer.pushByte(0);
    }
  }

  // Netscape 2.0 Application Extension for looping
  if (workFrames.length > 1) {
    writer.pushByte(0x21);
    writer.pushByte(0xff);
    writer.pushByte(11);
    writer.pushAscii("NETSCAPE2.0");
    writer.pushByte(3);
    writer.pushByte(1);
    writer.pushU16LE(clamp(Math.round(loopCount), 0, 65535));
    writer.pushByte(0);
  }

  // Comment Extension
  if (comment) {
    const text = String(comment).slice(0, 255);
    writer.pushByte(0x21);
    writer.pushByte(0xfe);
    writer.pushByte(text.length);
    writer.pushAscii(text);
    writer.pushByte(0);
  }

  const disposalMap = {
    unspecified: 0,
    combine: 1,
    replace: 2,
    previous: 3,
  };

  for (let i = 0; i < workFrames.length; i++) {
    const f = workFrames[i];
    const hasTrans = paletteInfo.transparentIndex >= 0;
    const dispCode = disposalMap[f.disposal] ?? 1;
    const gcePacked = ((dispCode & 0x07) << 2) | (hasTrans ? 1 : 0);
    const delayCs = clamp(Math.round((f.delayMs ?? 83) / 10), 0, 65535);

    // Graphic Control Extension
    writer.pushByte(0x21);
    writer.pushByte(0xf9);
    writer.pushByte(4);
    writer.pushByte(gcePacked);
    writer.pushU16LE(delayCs);
    writer.pushByte(hasTrans ? paletteInfo.transparentIndex : 0);
    writer.pushByte(0);

    // Image Descriptor
    writer.pushByte(0x2c);
    writer.pushU16LE(f.left || 0);
    writer.pushU16LE(f.top || 0);
    writer.pushU16LE(f.width);
    writer.pushU16LE(f.height);
    writer.pushByte(0); // Use GCT, non-interlaced

    const indices = quantizeFrameToIndexed(
      f.rgba,
      f.width,
      f.height,
      paletteInfo,
      { dither },
    );
    const lzw = lzwEncode(indices, Math.max(2, bpp));
    writer.pushByte(lzw.initCodeSize);
    writer.pushBytes(lzw.data);

    if (typeof onProgress === "function") {
      onProgress((i + 1) / workFrames.length);
    }
  }

  // GIF Trailer
  writer.pushByte(0x3b);
  return writer.toUint8Array();
}
