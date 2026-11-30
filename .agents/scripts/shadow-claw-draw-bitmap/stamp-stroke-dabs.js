/**
 * .agents/scripts/shadow-claw-draw-bitmap/stamp-stroke-dabs.js
 */

/** @import { BitmapSelection, Point2D, RgbaColor, StrokeDabOptions } from "../types.js" */

/**
 * Clipping and pixel-change telemetry passed into `stampCircleDab`.
 * @typedef {object} DabClipOptions
 * @property {BitmapSelection | null} selection
 * @property {number} offsetX
 * @property {number} offsetY
 * @property {{ pixelsChanged: number } | null} stats
 */

import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { parseHexColor } from "./parse-hex-color.js";
import { isDocPointSelected } from "./is-doc-point-selected.js";

/**
 * Stamps a single soft or hard circular brush/eraser dab onto `pixels`.
 * @param {Uint8ClampedArray} pixels
 * @param {number} width
 * @param {number} height
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius
 * @param {RgbaColor} rgba
 * @param {number} opacity
 * @param {number} hardness
 * @param {boolean} isEraser
 * @param {DabClipOptions | null} [clipOptions=null]
 * @returns {void}
 */
function stampCircleDab(
  pixels,
  width,
  height,
  cx,
  cy,
  radius,
  rgba,
  opacity,
  hardness,
  isEraser,
  clipOptions = null,
) {
  const minX = Math.max(0, Math.floor(cx - radius));
  const maxX = Math.min(width - 1, Math.ceil(cx + radius));
  const minY = Math.max(0, Math.floor(cy - radius));
  const maxY = Math.min(height - 1, Math.ceil(cy + radius));
  const hard = clamp(hardness, 0.05, 1);
  const sel = clipOptions?.selection || null;
  const ox = clipOptions?.offsetX || 0;
  const oy = clipOptions?.offsetY || 0;
  const stats = clipOptions?.stats || null;

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (sel && !isDocPointSelected(x + ox, y + oy, sel)) continue;
      const dist = Math.hypot(x - cx, y - cy);
      if (dist > radius) continue;
      let falloff = 1;
      if (hard < 1 && radius > 0.5) {
        const norm = dist / radius;
        if (norm > hard) {
          falloff = Math.max(0, 1 - (norm - hard) / (1 - hard));
        }
      }
      const alpha = clamp(opacity * falloff * (rgba.a / 255), 0, 1);
      if (alpha <= 0) continue;

      const i = (y * width + x) * 4;
      if (isEraser) {
        const prevA = pixels[i + 3];
        if (prevA === 0) continue;
        const nextA = Math.round(prevA * (1 - alpha));
        pixels[i + 3] = nextA;
        if (stats && nextA !== prevA) stats.pixelsChanged++;
      } else {
        const da = pixels[i + 3] / 255;
        const outA = alpha + da * (1 - alpha);
        if (outA > 0) {
          const nr = Math.round(
            (rgba.r * alpha + pixels[i] * da * (1 - alpha)) / outA,
          );
          const ng = Math.round(
            (rgba.g * alpha + pixels[i + 1] * da * (1 - alpha)) / outA,
          );
          const nb = Math.round(
            (rgba.b * alpha + pixels[i + 2] * da * (1 - alpha)) / outA,
          );
          const na = Math.round(outA * 255);
          if (
            stats &&
            (nr !== pixels[i] ||
              ng !== pixels[i + 1] ||
              nb !== pixels[i + 2] ||
              na !== pixels[i + 3])
          ) {
            stats.pixelsChanged++;
          }
          pixels[i] = nr;
          pixels[i + 1] = ng;
          pixels[i + 2] = nb;
          pixels[i + 3] = na;
        }
      }
    }
  }
}

/**
 * Interpolates a sequence of stroke points and stamps circular dabs along the path.
 * @param {Uint8ClampedArray} pixels
 * @param {number} width
 * @param {number} height
 * @param {Point2D[]} points
 * @param {StrokeDabOptions & { stats?: { pixelsChanged: number } | null }} [options]
 * @returns {Uint8ClampedArray}
 */
export function stampStrokeDabs(pixels, width, height, points, options = {}) {
  if (!Array.isArray(points) || points.length === 0) return pixels;
  const tool = options.tool || "brush";
  const isEraser = tool === "eraser";
  const isPencil = tool === "pencil";
  const size = clamp(options.size ?? 8, 1, 256);
  const radius = Math.max(0.5, size / 2);
  const opacity = clamp(options.opacity ?? 1, 0.01, 1);
  const hardness = isPencil ? 1 : clamp(options.hardness ?? 0.8, 0.05, 1);
  const rgba = parseHexColor(options.color || "#000000");
  const spacing = Math.max(1, radius * 0.35);
  const clipOptions =
    options.selection || options.offsetX || options.offsetY || options.stats
      ? {
          selection: options.selection || null,
          offsetX: options.offsetX || 0,
          offsetY: options.offsetY || 0,
          stats: options.stats || null,
        }
      : null;

  for (let i = 0; i < points.length; i++) {
    const p0 = points[i];
    if (i === 0) {
      stampCircleDab(
        pixels,
        width,
        height,
        p0.x,
        p0.y,
        radius,
        rgba,
        opacity,
        hardness,
        isEraser,
        clipOptions,
      );
      continue;
    }
    const prev = points[i - 1];
    const dist = Math.hypot(p0.x - prev.x, p0.y - prev.y);
    const steps = Math.max(1, Math.ceil(dist / spacing));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const ix = prev.x + (p0.x - prev.x) * t;
      const iy = prev.y + (p0.y - prev.y) * t;
      stampCircleDab(
        pixels,
        width,
        height,
        ix,
        iy,
        radius,
        rgba,
        opacity,
        hardness,
        isEraser,
        clipOptions,
      );
    }
  }
  return pixels;
}
