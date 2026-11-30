/**
 * .agents/scripts/shadow-claw-draw-apng-codec/decode-apng-to-png-frames.js
 */

/** @import { DecodedApng, DecodedApngFrame } from "../types.js" */

/**
 * Mutable accumulator for one APNG frame's IDAT/fdAT chunks before muxing.
 * @typedef {object} PendingApngFrame
 * @property {number} width
 * @property {number} height
 * @property {number} delayMs
 * @property {number} disposeOp
 * @property {number} blendOp
 * @property {Uint8Array[]} idatDatas
 */

import { PNG_SIG } from "./constants.js";
import { readU32BE } from "./read-u32-be.js";
import { makeChunk } from "./make-chunk.js";
import { parsePngChunks } from "./parse-png-chunks.js";
import { concatUint8Arrays } from "./concat-uint8-arrays.js";

/**
 * Reads an unsigned 16-bit big-endian integer from `u8` at offset `off`.
 * @param {Uint8Array} u8
 * @param {number} off
 * @returns {number}
 */
function readU16BE(u8, off) {
  return (u8[off] << 8) | u8[off + 1];
}

/**
 * Demux an APNG (or static PNG) into individual PNG frames + delays + loopCount.
 * @param {Uint8Array | ArrayBuffer} apngBytes
 * @returns {DecodedApng}
 */
export function decodeApngToPngFrames(apngBytes) {
  const chunks = parsePngChunks(apngBytes);
  const ihdrChunk = chunks.find((c) => c.type === "IHDR");
  if (!ihdrChunk) throw new Error("PNG/APNG missing IHDR.");

  const width = readU32BE(ihdrChunk.data, 0);
  const height = readU32BE(ihdrChunk.data, 4);
  const sharedHeaderChunks = chunks.filter(
    (c) => c.type === "PLTE" || c.type === "tRNS",
  );

  const actl = chunks.find((c) => c.type === "acTL");
  if (!actl) {
    // Static PNG
    return {
      width,
      height,
      loopCount: 0,
      frames: [
        {
          png:
            apngBytes instanceof Uint8Array
              ? apngBytes
              : new Uint8Array(apngBytes),
          delayMs: 83,
          disposeOp: 0,
          blendOp: 0,
        },
      ],
    };
  }

  const loopCount = readU32BE(actl.data, 4);
  /** @type {DecodedApngFrame[]} */
  const frames = [];
  /** @type {PendingApngFrame | null} */
  let currentFrame = null;

  /**
   * @param {PendingApngFrame | null} fr
   * @returns {void}
   */
  const finalizeFrame = (fr) => {
    if (!fr || fr.idatDatas.length === 0) return;
    const frameIhdr = new Uint8Array(ihdrChunk.data);
    const dv = new DataView(frameIhdr.buffer);
    dv.setUint32(0, fr.width, false);
    dv.setUint32(4, fr.height, false);
    const parts = [
      PNG_SIG,
      makeChunk("IHDR", frameIhdr),
      ...sharedHeaderChunks.map((c) => makeChunk(c.type, c.data)),
      ...fr.idatDatas.map((d) => makeChunk("IDAT", d)),
      makeChunk("IEND", new Uint8Array(0)),
    ];
    frames.push({
      png: concatUint8Arrays(parts),
      delayMs: fr.delayMs,
      disposeOp: fr.disposeOp,
      blendOp: fr.blendOp,
    });
  };

  for (const c of chunks) {
    if (c.type === "fcTL") {
      finalizeFrame(currentFrame);
      const fw = readU32BE(c.data, 4);
      const fh = readU32BE(c.data, 8);
      const num = readU16BE(c.data, 20);
      const den = readU16BE(c.data, 22) || 100;
      const delayMs = Math.round((num / den) * 1000);
      currentFrame = {
        width: fw,
        height: fh,
        delayMs,
        disposeOp: c.data[24],
        blendOp: c.data[25],
        idatDatas: [],
      };
    } else if (c.type === "IDAT") {
      if (!currentFrame) {
        currentFrame = {
          width,
          height,
          delayMs: 83,
          disposeOp: 0,
          blendOp: 0,
          idatDatas: [],
        };
      }
      currentFrame.idatDatas.push(c.data);
    } else if (c.type === "fdAT" && currentFrame) {
      currentFrame.idatDatas.push(c.data.subarray(4));
    }
  }
  finalizeFrame(currentFrame);

  return { width, height, loopCount, frames };
}
