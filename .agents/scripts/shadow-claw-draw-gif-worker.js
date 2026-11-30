/**
 * .agents/scripts/shadow-claw-draw-gif-worker.js
 *
 * Offline Module Web Worker for ShadowClaw Draw GIF89a encoding & decoding.
 * Uses pure-JS GIMP-ported quantization, delta optimization, and LZW codec.
 */

import { encodeGif } from "./shadow-claw-draw-gif-codec/encode-gif.js";
import { decodeGif } from "./shadow-claw-draw-gif-codec/decode-gif.js";

/**
 * Minimal worker global scope surface supporting `postMessage(msg, transfer)`.
 * @type {{
 *   addEventListener?: typeof self.addEventListener,
 *   postMessage: (message: unknown, transfer?: Transferable[]) => void,
 * } | undefined}
 */
const workerScope =
  typeof self !== "undefined"
    ? /** @type {{ addEventListener?: typeof self.addEventListener, postMessage: (message: unknown, transfer?: Transferable[]) => void }} */ (
        /** @type {unknown} */ (self)
      )
    : undefined;

if (workerScope && typeof workerScope.addEventListener === "function") {
  workerScope.addEventListener("message", (event) => {
    const { id, action, payload } = event.data || {};
    try {
      if (action === "encode") {
        const bytes = encodeGif({
          ...payload,
          onProgress: (ratio) => {
            workerScope.postMessage({ id, type: "progress", ratio });
          },
        });
        workerScope.postMessage({ id, type: "done", bytes }, [
          /** @type {ArrayBuffer} */ (bytes.buffer),
        ]);
      } else if (action === "decode") {
        const decoded = decodeGif(payload.bytes);
        workerScope.postMessage({ id, type: "done", decoded });
      } else {
        throw new Error(`Unknown GIF worker action: ${action}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      workerScope.postMessage({
        id,
        type: "error",
        error: msg,
      });
    }
  });
}
