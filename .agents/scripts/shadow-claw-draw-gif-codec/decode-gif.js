/**
 * .agents/scripts/shadow-claw-draw-gif-codec/decode-gif.js
 */

/** @import { DecodedGif, DisposalMode, GifFrameInput } from "../types.js" */

import { unoptimizeAnimationFrames } from "../shadow-claw-draw-gif-optimize/unoptimize-animation-frames.js";

/**
 * Decodes variable-width LZW compressed GIF image data sub-blocks into palette indices.
 * @param {Uint8Array} bytes
 * @param {{ pos: number }} offsetObj
 * @param {number} minCodeSize
 * @param {number} pixelCount
 * @returns {Uint8Array}
 */
function lzwDecode(bytes, offsetObj, minCodeSize, pixelCount) {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;

  // Read all data sub-blocks into a contiguous buffer
  /** @type {number[]} */
  const subBytes = [];
  while (offsetObj.pos < bytes.length) {
    const blockLen = bytes[offsetObj.pos++];
    if (blockLen === 0) break;
    for (let i = 0; i < blockLen && offsetObj.pos < bytes.length; i++) {
      subBytes.push(bytes[offsetObj.pos++]);
    }
  }

  let bitPos = 0;
  const totalBits = subBytes.length * 8;
  /**
   * @param {number} width
   * @returns {number}
   */
  const readBits = (width) => {
    if (bitPos + width > totalBits) return -1;
    let code = 0;
    for (let i = 0; i < width; i++) {
      const byteIdx = (bitPos + i) >> 3;
      const bitIdx = (bitPos + i) & 7;
      if ((subBytes[byteIdx] >> bitIdx) & 1) {
        code |= 1 << i;
      }
    }
    bitPos += width;
    return code;
  };

  const prefix = new Int32Array(4096);
  const suffix = new Uint8Array(4096);
  const stack = new Uint8Array(4096);

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let maxCode = 1 << codeSize;

  const resetDict = () => {
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
    maxCode = 1 << codeSize;
  };

  const out = new Uint8Array(pixelCount);
  let outIdx = 0;
  let oldCode = -1;
  let firstChar = 0;

  while (outIdx < pixelCount) {
    const code = readBits(codeSize);
    if (code < 0 || code === eoiCode) break;

    if (code === clearCode) {
      resetDict();
      oldCode = -1;
      continue;
    }

    if (oldCode === -1) {
      if (code < clearCode) {
        out[outIdx++] = code;
        firstChar = code;
        oldCode = code;
      }
      continue;
    }

    let inCode = code;
    let stackTop = 0;
    if (code >= nextCode) {
      stack[stackTop++] = firstChar;
      inCode = oldCode;
    }

    while (inCode >= clearCode && stackTop < 4096) {
      stack[stackTop++] = suffix[inCode];
      inCode = prefix[inCode];
    }
    firstChar = inCode & 0xff;
    stack[stackTop++] = firstChar;

    for (let i = stackTop - 1; i >= 0 && outIdx < pixelCount; i--) {
      out[outIdx++] = stack[i];
    }

    if (nextCode < 4096) {
      prefix[nextCode] = oldCode;
      suffix[nextCode] = firstChar;
      nextCode++;
      if (nextCode >= maxCode && codeSize < 12) {
        codeSize++;
        maxCode = 1 << codeSize;
      }
    }

    oldCode = code;
  }

  return out;
}

/**
 * Reorders interlaced GIF rows (`pass 0..3`) back into progressive scanlines.
 * @param {Uint8Array} indices
 * @param {number} width
 * @param {number} height
 * @returns {Uint8Array}
 */
function deinterlaceIndices(indices, width, height) {
  const out = new Uint8Array(indices.length);
  const passes = [
    [0, 8],
    [4, 8],
    [2, 4],
    [1, 2],
  ];
  let srcRow = 0;
  for (const [start, step] of passes) {
    for (let y = start; y < height; y += step) {
      out.set(
        indices.subarray(srcRow * width, (srcRow + 1) * width),
        y * width,
      );
      srcRow++;
    }
  }
  return out;
}

/**
 * Decode GIF87a/GIF89a bytes into coalesced full-canvas RGBA frames.
 * @param {Uint8Array | ArrayBuffer} inputBytes
 * @returns {DecodedGif}
 */
export function decodeGif(inputBytes) {
  const bytes =
    inputBytes instanceof Uint8Array ? inputBytes : new Uint8Array(inputBytes);
  if (bytes.length < 13) {
    throw new Error("Invalid GIF data: file too short.");
  }

  const sig = String.fromCharCode(...bytes.slice(0, 6));
  if (sig !== "GIF87a" && sig !== "GIF89a") {
    throw new Error(`Unsupported GIF signature: ${sig}`);
  }

  /**
   * @param {number} p
   * @returns {number}
   */
  const u16 = (p) => bytes[p] | (bytes[p + 1] << 8);
  const width = u16(6);
  const height = u16(8);
  const packed = bytes[10];
  const hasGct = (packed & 0x80) !== 0;
  const gctCount = 1 << ((packed & 0x07) + 1);

  const posObj = { pos: 13 };
  /** @type {Uint8Array | null} */
  let gct = null;
  if (hasGct) {
    gct = bytes.slice(posObj.pos, posObj.pos + gctCount * 3);
    posObj.pos += gctCount * 3;
  }

  let loopCount = 0;
  /** @type {{ disposal: DisposalMode, delayMs: number, transparentIndex: number }} */
  let gce = {
    disposal: "combine",
    delayMs: 100,
    transparentIndex: -1,
  };
  /** @type {DisposalMode[]} */
  const disposalNames = [
    "unspecified",
    "combine",
    "replace",
    "previous",
    "unspecified",
    "unspecified",
    "unspecified",
    "unspecified",
  ];

  /** @type {GifFrameInput[]} */
  const rawFrames = [];

  while (posObj.pos < bytes.length) {
    const introducer = bytes[posObj.pos++];
    if (introducer === 0x3b) break; // Trailer

    if (introducer === 0x21) {
      const label = bytes[posObj.pos++];
      if (label === 0xf9) {
        const size = bytes[posObj.pos++];
        if (size >= 4) {
          const gPacked = bytes[posObj.pos];
          const delayCs = u16(posObj.pos + 1);
          const tIdx = bytes[posObj.pos + 3];
          gce = {
            disposal: disposalNames[(gPacked >> 2) & 0x07] || "combine",
            delayMs: delayCs * 10,
            transparentIndex: (gPacked & 0x01) !== 0 ? tIdx : -1,
          };
        }
        posObj.pos += size;
        while (posObj.pos < bytes.length) {
          const b = bytes[posObj.pos++];
          if (b === 0) break;
          posObj.pos += b;
        }
      } else if (label === 0xff) {
        const appLen = bytes[posObj.pos++];
        const appId = String.fromCharCode(
          ...bytes.slice(posObj.pos, posObj.pos + appLen),
        );
        posObj.pos += appLen;
        const subBlocks = [];
        while (posObj.pos < bytes.length) {
          const b = bytes[posObj.pos++];
          if (b === 0) break;
          for (let i = 0; i < b && posObj.pos < bytes.length; i++) {
            subBlocks.push(bytes[posObj.pos++]);
          }
        }
        if (
          (appId === "NETSCAPE2.0" || appId === "ANIMEXTS1.0") &&
          subBlocks.length >= 3 &&
          subBlocks[0] === 1
        ) {
          loopCount = subBlocks[1] | (subBlocks[2] << 8);
        }
      } else {
        while (posObj.pos < bytes.length) {
          const b = bytes[posObj.pos++];
          if (b === 0) break;
          posObj.pos += b;
        }
      }
      continue;
    }

    if (introducer === 0x2c) {
      const left = u16(posObj.pos);
      const top = u16(posObj.pos + 2);
      const fw = u16(posObj.pos + 4);
      const fh = u16(posObj.pos + 6);
      const imgPacked = bytes[posObj.pos + 8];
      posObj.pos += 9;

      const hasLct = (imgPacked & 0x80) !== 0;
      const interlaced = (imgPacked & 0x40) !== 0;
      const lctCount = 1 << ((imgPacked & 0x07) + 1);
      let activeTable = gct;
      if (hasLct) {
        activeTable = bytes.slice(posObj.pos, posObj.pos + lctCount * 3);
        posObj.pos += lctCount * 3;
      }

      const minCodeSize = bytes[posObj.pos++];
      let indices = lzwDecode(bytes, posObj, minCodeSize, fw * fh);
      if (interlaced) {
        indices = deinterlaceIndices(indices, fw, fh);
      }

      const rgba = new Uint8ClampedArray(fw * fh * 4);
      for (let i = 0; i < fw * fh; i++) {
        const cIdx = indices[i];
        if (cIdx === gce.transparentIndex) {
          rgba[i * 4 + 3] = 0;
        } else if (activeTable && cIdx * 3 + 2 < activeTable.length) {
          rgba[i * 4] = activeTable[cIdx * 3];
          rgba[i * 4 + 1] = activeTable[cIdx * 3 + 1];
          rgba[i * 4 + 2] = activeTable[cIdx * 3 + 2];
          rgba[i * 4 + 3] = 255;
        }
      }

      rawFrames.push({
        left,
        top,
        width: fw,
        height: fh,
        rgba,
        delayMs: gce.delayMs || 100,
        disposal: gce.disposal,
      });

      gce = { disposal: "combine", delayMs: 100, transparentIndex: -1 };
    }
  }

  return {
    width,
    height,
    loopCount,
    frames: unoptimizeAnimationFrames(rawFrames, width, height),
  };
}
