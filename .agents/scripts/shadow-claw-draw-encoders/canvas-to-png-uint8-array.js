/**
 * .agents/scripts/shadow-claw-draw-encoders/canvas-to-png-uint8-array.js
 */

/** @import { CanvasLike } from "../types.js" */

/**
 * Encodes a rendered 2D canvas into PNG bytes (`toBlob` with `toDataURL` fallback).
 * @param {CanvasLike} canvas
 * @returns {Promise<Uint8Array>}
 */
export async function canvasToPngUint8Array(canvas) {
  if (typeof canvas.toBlob === "function") {
    /** @type {Blob | null} */
    const blob = await new Promise((resolve) =>
      canvas.toBlob?.(resolve, "image/png"),
    );
    if (blob) return new Uint8Array(await blob.arrayBuffer());
  }
  const dataUrl = canvas.toDataURL ? canvas.toDataURL("image/png") : "";
  const b64 = dataUrl.split(",")[1] || "";
  const bin = atob(b64);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}
