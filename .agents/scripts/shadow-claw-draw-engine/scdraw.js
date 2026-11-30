/**
 * .agents/scripts/shadow-claw-draw-engine/scdraw.js
 */

/** @import { DrawGlobalThis } from "../types.js" */

import { DrawEngine } from "./shadow-claw-draw-engine.js";

const g = /** @type {DrawGlobalThis | { __scdraw?: DrawEngine }} */ (
  typeof globalThis !== "undefined" ? globalThis : {}
);
if (!g.__scdraw || !(g.__scdraw instanceof DrawEngine)) {
  g.__scdraw = new DrawEngine();
}

/**
 * Singleton reactive `DrawEngine` instance shared across components and WebMCP adapter.
 * @type {DrawEngine}
 */
export const scdraw = g.__scdraw;
