/**
 * .agents/scripts/shadow-claw-draw-apng-codec/encode-apng-from-png-frames.js
 */

/** @import { ApngEncodeOptions } from "../types.js" */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { PNG_SIG } from "./constants.js";
import { readU32BE } from "./read-u32-be.js";
import { makeChunk } from "./make-chunk.js";
import { parsePngChunks } from "./parse-png-chunks.js";
import { concatUint8Arrays } from "./concat-uint8-arrays.js";

/**
 * Serializes a 26-byte APNG `fcTL` frame control chunk payload.
 * @param {{ seq: number, width: number, height: number, xOffset?: number, yOffset?: number, delayMs?: number, disposeOp?: number, blendOp?: number }} params
 * @returns {Uint8Array}
 */
function buildFctlData({
  seq,
  width,
  height,
  xOffset = 0,
  yOffset = 0,
  delayMs = 83,
  disposeOp = 1,
  blendOp = 0,
}) {
  const buf = new Uint8Array(26);
  const dv = new DataView(buf.buffer);
  dv.setUint32(0, seq, false);
  dv.setUint32(4, width, false);
  dv.setUint32(8, height, false);
  dv.setUint32(12, xOffset, false);
  dv.setUint32(16, yOffset, false);
  dv.setUint16(20, clamp(Math.round(delayMs), 1, 65535), false);
  dv.setUint16(22, 1000, false); // denominator = 1000 -> milliseconds
  buf[24] = disposeOp;
  buf[25] = blendOp;
  return buf;
}

/**
 * Mux an array of PNG Uint8Arrays into an animated APNG Uint8Array.
 * @param {Array<Uint8Array | ArrayBuffer>} pngFrames
 * @param {ApngEncodeOptions} [options]
 * @returns {Uint8Array}
 */
export function encodeApngFromPngFrames(
  pngFrames,
  { delaysMs = [], loopCount = 0 } = {},
) {
  if (!Array.isArray(pngFrames) || pngFrames.length === 0) {
    throw new Error("encodeApngFromPngFrames requires at least one PNG frame.");
  }

  const parsedFrames = pngFrames.map((bytes) => parsePngChunks(bytes));
  const firstIhdr = parsedFrames[0].find((c) => c.type === "IHDR");
  if (!firstIhdr) throw new Error("Frame 0 missing PNG IHDR chunk.");

  const width = readU32BE(firstIhdr.data, 0);
  const height = readU32BE(firstIhdr.data, 4);

  const outParts = [PNG_SIG, makeChunk("IHDR", firstIhdr.data)];

  // Include PLTE / tRNS / ancillary chunks from frame 0 before IDAT if any
  for (const c of parsedFrames[0]) {
    if (c.type === "PLTE" || c.type === "tRNS") {
      outParts.push(makeChunk(c.type, c.data));
    }
  }

  // acTL (Animation Control)
  const actl = new Uint8Array(8);
  const actlDv = new DataView(actl.buffer);
  actlDv.setUint32(0, parsedFrames.length, false);
  actlDv.setUint32(4, clamp(Math.round(loopCount || 0), 0, 0x7fffffff), false);
  outParts.push(makeChunk("acTL", actl));

  let seq = 0;
  for (let i = 0; i < parsedFrames.length; i++) {
    const chunks = parsedFrames[i];
    const ihdr = chunks.find((c) => c.type === "IHDR");
    const fw = ihdr ? readU32BE(ihdr.data, 0) : width;
    const fh = ihdr ? readU32BE(ihdr.data, 4) : height;
    const delayMs = delaysMs[i] ?? 83;

    outParts.push(
      makeChunk(
        "fcTL",
        buildFctlData({
          seq: seq++,
          width: fw,
          height: fh,
          delayMs,
          disposeOp: 1, // APNG_DISPOSE_OP_BACKGROUND (clean transparent reset)
          blendOp: 0, // APNG_BLEND_OP_SOURCE
        }),
      ),
    );

    const idats = chunks.filter((c) => c.type === "IDAT");
    if (i === 0) {
      for (const idat of idats) {
        outParts.push(makeChunk("IDAT", idat.data));
      }
    } else {
      for (const idat of idats) {
        const fdat = new Uint8Array(4 + idat.data.length);
        new DataView(fdat.buffer).setUint32(0, seq++, false);
        fdat.set(idat.data, 4);
        outParts.push(makeChunk("fdAT", fdat));
      }
    }
  }

  outParts.push(makeChunk("IEND", new Uint8Array(0)));
  return concatUint8Arrays(outParts);
}
