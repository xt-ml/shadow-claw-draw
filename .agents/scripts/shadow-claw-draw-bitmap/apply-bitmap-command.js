/**
 * .agents/scripts/shadow-claw-draw-bitmap/apply-bitmap-command.js
 */

/**
 * @import {
 *   BitmapCommand,
 *   BitmapCommandResult,
 *   BitmapDocument,
 *   BitmapLayer,
 *   BitmapSelection,
 *   FilterNumericKey,
 *   Point2D,
 *   Rect2D,
 * } from "../types.js"
 */

import {
  BLEND_MODES,
  MAX_CANVAS_SIZE,
} from "../shadow-claw-draw-schema/constants.js";
import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { DEFAULT_SHADOW_COLOR } from "../shadow-claw-draw-filters/constants.js";
import { resetFilters } from "../shadow-claw-draw-filters/reset-filters.js";
import { parseHexColor } from "./parse-hex-color.js";
import { createFilledBuffer } from "./create-filled-buffer.js";
import { createBitmapLayer } from "./create-bitmap-layer.js";
import { cloneBitmapDocument } from "./clone-bitmap-document.js";
import { blendPixel } from "./blend-pixel.js";
import { compositeBitmapLayers } from "./composite-bitmap-layers.js";
import { docToLayerPoint } from "./doc-to-layer-point.js";
import { isDocPointSelected } from "./is-doc-point-selected.js";
import { clampSelectionToDoc } from "./clamp-selection-to-doc.js";
import { ensureLayerCoversDocRect } from "./ensure-layer-covers-doc-rect.js";
import { findBitmapLayer } from "./find-bitmap-layer.js";
import { extractSelectionPixels } from "./extract-selection-pixels.js";
import { stampStrokeDabs } from "./stamp-stroke-dabs.js";
import { floodFillPixels } from "./flood-fill-pixels.js";
import { flipPixelsHorizontal } from "./flip-pixels-horizontal.js";
import { flipPixelsVertical } from "./flip-pixels-vertical.js";
import { rotatePixels90CW } from "./rotate-pixels-90-cw.js";
import { rotatePixels90CCW } from "./rotate-pixels-90-ccw.js";
import { applyLevelsAndDesaturate } from "./apply-levels-and-desaturate.js";

/**
 * Throws if `layer` is locked.
 * @param {BitmapLayer | null | undefined} layer
 * @returns {void}
 */
function assertLayerUnlocked(layer) {
  if (layer && layer.locked) {
    throw new Error(`Bitmap layer "${layer.name}" (${layer.id}) is locked.`);
  }
}

/**
 * Computes the minimal document-space bounding rect affected by a brush stroke.
 * @param {Point2D[]} points
 * @param {number | undefined} size
 * @param {number} docWidth
 * @param {number} docHeight
 * @param {BitmapSelection | null | undefined} selection
 * @returns {Rect2D | null}
 */
function computeStrokeTargetRect(points, size, docWidth, docHeight, selection) {
  if (!Array.isArray(points) || points.length === 0) return null;
  const radius = Math.max(0.5, clamp(size ?? 8, 1, 256) / 2);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    const x = Number(p?.x ?? 0);
    const y = Number(p?.y ?? 0);
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  let rx0 = clamp(Math.floor(minX - radius), 0, docWidth);
  let ry0 = clamp(Math.floor(minY - radius), 0, docHeight);
  let rx1 = clamp(Math.ceil(maxX + radius) + 1, 0, docWidth);
  let ry1 = clamp(Math.ceil(maxY + radius) + 1, 0, docHeight);

  if (selection && !selection.inverted) {
    rx0 = Math.max(rx0, selection.x);
    ry0 = Math.max(ry0, selection.y);
    rx1 = Math.min(rx1, selection.x + selection.width);
    ry1 = Math.min(ry1, selection.y + selection.height);
  }
  if (rx1 <= rx0 || ry1 <= ry0) return null;
  return { x: rx0, y: ry0, width: rx1 - rx0, height: ry1 - ry0 };
}

/**
 * Clears all pixels on `layer` inside `sel`, returning the count of cleared pixels.
 * @param {BitmapLayer} layer
 * @param {number} docWidth
 * @param {number} docHeight
 * @param {BitmapSelection | null | undefined} sel
 * @returns {number}
 */
function clearSelectedDocPixels(layer, docWidth, docHeight, sel) {
  const ox = layer.offsetX || 0;
  const oy = layer.offsetY || 0;
  const x0 = Math.max(0, ox);
  const y0 = Math.max(0, oy);
  const x1 = Math.min(docWidth, ox + layer.width);
  const y1 = Math.min(docHeight, oy + layer.height);
  let pixelsCleared = 0;

  for (let docY = y0; docY < y1; docY++) {
    const ly = docY - oy;
    for (let docX = x0; docX < x1; docX++) {
      if (sel && !isDocPointSelected(docX, docY, sel)) continue;
      const lx = docX - ox;
      const idx = (ly * layer.width + lx) * 4;
      if (
        layer.pixels[idx] !== 0 ||
        layer.pixels[idx + 1] !== 0 ||
        layer.pixels[idx + 2] !== 0 ||
        layer.pixels[idx + 3] !== 0
      ) {
        layer.pixels[idx] = 0;
        layer.pixels[idx + 1] = 0;
        layer.pixels[idx + 2] = 0;
        layer.pixels[idx + 3] = 0;
        pixelsCleared++;
      }
    }
  }
  return pixelsCleared;
}

/**
 * Transactional reducer for all Bitmap Studio edits.
 * @param {BitmapDocument} doc
 * @param {BitmapCommand} cmd
 * @returns {BitmapCommandResult}
 */
export function applyBitmapCommand(doc, cmd) {
  if (!doc || typeof doc !== "object")
    throw new Error("Invalid bitmap document.");
  if (!cmd || !cmd.type) throw new Error("Bitmap command requires type.");

  const next = cloneBitmapDocument(doc);

  switch (cmd.type) {
    case "add_layer": {
      const layer = createBitmapLayer({
        id: cmd.id,
        name: cmd.name || `Layer ${next.layers.length + 1}`,
        width: cmd.width ?? next.width,
        height: cmd.height ?? next.height,
        offsetX: cmd.offsetX ?? 0,
        offsetY: cmd.offsetY ?? 0,
        fill: cmd.fill || "transparent",
        opacity: cmd.opacity ?? 1,
        blendMode: cmd.blendMode || "normal",
        pixels: cmd.pixels || null,
      });
      next.layers.push(layer);
      return { doc: next, changed: true, result: { ok: true, layer } };
    }

    case "remove_layer": {
      if (next.layers.length <= 1) {
        throw new Error("Cannot remove the last bitmap layer.");
      }
      const idx = next.layers.findIndex((l) => l.id === cmd.layerId);
      if (idx === -1) throw new Error(`Bitmap layer not found: ${cmd.layerId}`);
      const [removed] = next.layers.splice(idx, 1);
      return {
        doc: next,
        changed: true,
        result: { ok: true, removedId: removed.id },
      };
    }

    case "update_layer": {
      const layer = next.layers.find((l) => l.id === cmd.layerId);
      if (!layer) throw new Error(`Bitmap layer not found: ${cmd.layerId}`);
      const p = cmd.patch || {};
      if (p.name !== undefined) layer.name = String(p.name);
      if (p.visible !== undefined) layer.visible = Boolean(p.visible);
      if (p.locked !== undefined) layer.locked = Boolean(p.locked);
      if (p.opacity !== undefined) layer.opacity = clamp(p.opacity, 0, 1);
      if (p.blendMode !== undefined && BLEND_MODES.includes(p.blendMode)) {
        layer.blendMode = p.blendMode;
      }
      if (p.offsetX !== undefined) layer.offsetX = Math.round(p.offsetX);
      if (p.offsetY !== undefined) layer.offsetY = Math.round(p.offsetY);
      return { doc: next, changed: true, result: { ok: true, layer } };
    }

    case "reorder_layer": {
      const from = next.layers.findIndex((l) => l.id === cmd.layerId);
      if (from === -1)
        throw new Error(`Bitmap layer not found: ${cmd.layerId}`);
      const to = clamp(Math.round(cmd.toIndex), 0, next.layers.length - 1);
      const [layer] = next.layers.splice(from, 1);
      next.layers.splice(to, 0, layer);
      return { doc: next, changed: true, result: { ok: true } };
    }

    case "merge_down": {
      const idx = next.layers.findIndex((l) => l.id === cmd.layerId);
      if (idx <= 0) throw new Error("No layer below to merge down into.");
      const upper = next.layers[idx];
      const lower = next.layers[idx - 1];
      assertLayerUnlocked(lower);
      const mergedDoc = { ...next, layers: [lower, upper] };
      lower.pixels = compositeBitmapLayers(mergedDoc);
      lower.width = next.width;
      lower.height = next.height;
      lower.offsetX = 0;
      lower.offsetY = 0;
      next.layers.splice(idx, 1);
      return {
        doc: next,
        changed: true,
        result: { ok: true, layerId: lower.id },
      };
    }

    case "flatten": {
      const flat = compositeBitmapLayers(next);
      next.layers = [
        createBitmapLayer({
          id: next.layers[0]?.id || "blayer_1",
          name: "Flattened",
          width: next.width,
          height: next.height,
          pixels: flat,
        }),
      ];
      return { doc: next, changed: true, result: { ok: true } };
    }

    case "draw_stroke": {
      const layer = findBitmapLayer(next, cmd.layerId);
      assertLayerUnlocked(layer);
      const tool = cmd.tool || "brush";
      const size = cmd.size ?? 8;
      const targetRect = computeStrokeTargetRect(
        cmd.points || [],
        size,
        next.width,
        next.height,
        next.selection,
      );
      if (!targetRect) {
        return {
          doc,
          changed: false,
          result: { ok: true, layerId: layer.id, pixelsChanged: 0 },
        };
      }

      if (tool === "eraser") {
        const ox = layer.offsetX || 0;
        const oy = layer.offsetY || 0;
        const overlapsLayer =
          targetRect.x + targetRect.width > ox &&
          targetRect.x < ox + layer.width &&
          targetRect.y + targetRect.height > oy &&
          targetRect.y < oy + layer.height;
        if (!overlapsLayer) {
          return {
            doc,
            changed: false,
            result: { ok: true, layerId: layer.id, pixelsChanged: 0 },
          };
        }
      } else {
        ensureLayerCoversDocRect(layer, targetRect);
      }

      const layerPoints = /** @type {Point2D[]} */ (cmd.points || []).map((p) =>
        docToLayerPoint(layer, p),
      );
      const stats = { pixelsChanged: 0 };
      stampStrokeDabs(layer.pixels, layer.width, layer.height, layerPoints, {
        tool,
        size,
        hardness: cmd.hardness ?? 0.8,
        opacity: cmd.opacity ?? 1,
        color: cmd.color || "#000000",
        selection: next.selection,
        offsetX: layer.offsetX || 0,
        offsetY: layer.offsetY || 0,
        stats,
      });
      if (stats.pixelsChanged === 0) {
        return {
          doc,
          changed: false,
          result: { ok: true, layerId: layer.id, pixelsChanged: 0 },
        };
      }
      return {
        doc: next,
        changed: true,
        result: {
          ok: true,
          layerId: layer.id,
          pixelsChanged: stats.pixelsChanged,
        },
      };
    }

    case "flood_fill": {
      const layer = findBitmapLayer(next, cmd.layerId);
      assertLayerUnlocked(layer);
      const docX = Math.round(cmd.x ?? 0);
      const docY = Math.round(cmd.y ?? 0);
      if (
        docX < 0 ||
        docX >= next.width ||
        docY < 0 ||
        docY >= next.height ||
        (next.selection && !isDocPointSelected(docX, docY, next.selection))
      ) {
        return {
          doc,
          changed: false,
          result: { ok: true, pixelsChanged: 0 },
        };
      }

      const fillRect =
        next.selection && !next.selection.inverted
          ? next.selection
          : { x: 0, y: 0, width: next.width, height: next.height };
      ensureLayerCoversDocRect(layer, fillRect);
      const lp = docToLayerPoint(layer, { x: docX, y: docY });
      const count = floodFillPixels(
        layer.pixels,
        layer.width,
        layer.height,
        lp.x,
        lp.y,
        cmd.color || "#38bdf8",
        cmd.tolerance ?? 24,
        cmd.contiguous !== false,
        {
          selection: next.selection,
          offsetX: layer.offsetX || 0,
          offsetY: layer.offsetY || 0,
          docWidth: next.width,
          docHeight: next.height,
        },
      );
      if (count === 0) {
        return {
          doc,
          changed: false,
          result: { ok: true, pixelsChanged: 0 },
        };
      }
      return {
        doc: next,
        changed: true,
        result: { ok: true, pixelsChanged: count },
      };
    }

    case "crop": {
      const rect = cmd.rect || next.selection;
      if (!rect || rect.width < 1 || rect.height < 1) {
        throw new Error("Crop requires a valid selection rectangle.");
      }
      if (rect.inverted) {
        throw new Error("Cannot crop an inverted selection.");
      }
      const x0 = clamp(Math.round(rect.x), 0, next.width - 1);
      const y0 = clamp(Math.round(rect.y), 0, next.height - 1);
      const cw = clamp(Math.round(rect.width), 1, next.width - x0);
      const ch = clamp(Math.round(rect.height), 1, next.height - y0);
      for (const layer of next.layers) {
        const out = new Uint8ClampedArray(cw * ch * 4);
        const ox = layer.offsetX || 0;
        const oy = layer.offsetY || 0;
        for (let dy = 0; dy < ch; dy++) {
          const ly = y0 + dy - oy;
          if (ly < 0 || ly >= layer.height) continue;
          for (let dx = 0; dx < cw; dx++) {
            const lx = x0 + dx - ox;
            if (lx < 0 || lx >= layer.width) continue;
            const si = (ly * layer.width + lx) * 4;
            const di = (dy * cw + dx) * 4;
            out[di] = layer.pixels[si];
            out[di + 1] = layer.pixels[si + 1];
            out[di + 2] = layer.pixels[si + 2];
            out[di + 3] = layer.pixels[si + 3];
          }
        }
        layer.width = cw;
        layer.height = ch;
        layer.offsetX = 0;
        layer.offsetY = 0;
        layer.pixels = out;
      }
      next.width = cw;
      next.height = ch;
      next.isCropped = true;
      next.selection = null;
      return {
        doc: next,
        changed: true,
        result: { ok: true, width: cw, height: ch },
      };
    }

    case "flip_h": {
      for (const layer of next.layers) {
        layer.pixels = flipPixelsHorizontal(
          layer.pixels,
          layer.width,
          layer.height,
        );
        layer.offsetX = next.width - (layer.offsetX || 0) - layer.width;
      }
      if (next.selection) {
        next.selection = {
          ...next.selection,
          x: next.width - next.selection.x - next.selection.width,
        };
      }
      next.isFlippedH = !next.isFlippedH;
      return {
        doc: next,
        changed: true,
        result: { ok: true, isFlippedH: next.isFlippedH },
      };
    }

    case "flip_v": {
      for (const layer of next.layers) {
        layer.pixels = flipPixelsVertical(
          layer.pixels,
          layer.width,
          layer.height,
        );
        layer.offsetY = next.height - (layer.offsetY || 0) - layer.height;
      }
      if (next.selection) {
        next.selection = {
          ...next.selection,
          y: next.height - next.selection.y - next.selection.height,
        };
      }
      next.isFlippedV = !next.isFlippedV;
      return {
        doc: next,
        changed: true,
        result: { ok: true, isFlippedV: next.isFlippedV },
      };
    }

    case "rotate_90": {
      const ccw = Boolean(cmd.ccw);
      const oldW = next.width;
      const oldH = next.height;
      for (const layer of next.layers) {
        const oldLW = layer.width;
        const oldLH = layer.height;
        const oldOx = layer.offsetX || 0;
        const oldOy = layer.offsetY || 0;
        const res = ccw
          ? rotatePixels90CCW(layer.pixels, oldLW, oldLH)
          : rotatePixels90CW(layer.pixels, oldLW, oldLH);
        layer.width = res.width;
        layer.height = res.height;
        layer.pixels = res.pixels;
        if (ccw) {
          layer.offsetX = oldOy;
          layer.offsetY = oldW - oldOx - oldLW;
        } else {
          layer.offsetX = oldH - oldOy - oldLH;
          layer.offsetY = oldOx;
        }
      }
      next.width = oldH;
      next.height = oldW;
      if (next.selection) {
        const s = next.selection;
        next.selection = ccw
          ? {
              ...s,
              x: s.y,
              y: oldW - s.x - s.width,
              width: s.height,
              height: s.width,
            }
          : {
              ...s,
              x: oldH - s.y - s.height,
              y: s.x,
              width: s.height,
              height: s.width,
            };
      }
      next.rotation = (next.rotation + (ccw ? 270 : 90)) % 360;
      return {
        doc: next,
        changed: true,
        result: {
          ok: true,
          width: next.width,
          height: next.height,
          rotation: next.rotation,
        },
      };
    }

    case "resize": {
      const newW = clamp(
        Math.round(cmd.width || next.width),
        1,
        MAX_CANVAS_SIZE,
      );
      const newH = clamp(
        Math.round(cmd.height || next.height),
        1,
        MAX_CANVAS_SIZE,
      );
      for (const layer of next.layers) {
        const fillColor =
          layer.id === "blayer_1" &&
          next.background &&
          next.background !== "transparent"
            ? next.background
            : "transparent";
        const resized = createFilledBuffer(newW, newH, fillColor);
        const copyW = Math.min(newW, layer.width);
        const copyH = Math.min(newH, layer.height);
        for (let y = 0; y < copyH; y++) {
          const srcRow = y * layer.width * 4;
          const dstRow = y * newW * 4;
          resized.set(
            layer.pixels.subarray(srcRow, srcRow + copyW * 4),
            dstRow,
          );
        }
        layer.width = newW;
        layer.height = newH;
        layer.pixels = resized;
      }
      next.width = newW;
      next.height = newH;
      if (next.selection) {
        next.selection = clampSelectionToDoc(next.selection, newW, newH);
      }
      return {
        doc: next,
        changed: true,
        result: { ok: true, width: newW, height: newH },
      };
    }

    case "set_filter": {
      if (cmd.shadowColor !== undefined) {
        next.shadowColor = String(cmd.shadowColor);
      }
      if (cmd.key && cmd.key in next.filters) {
        const ctrl = next.filters[/** @type {FilterNumericKey} */ (cmd.key)];
        ctrl.val = clamp(Number(cmd.value), ctrl.min, ctrl.max);
      }
      return { doc: next, changed: true, result: { ok: true } };
    }

    case "reset_filters":
    case "reset_all": {
      next.filters = resetFilters(next.filters);
      next.shadowColor = DEFAULT_SHADOW_COLOR;
      if (cmd.type === "reset_all") {
        next.rotation = 0;
        next.isFlippedH = false;
        next.isFlippedV = false;
        next.isCropped = false;
        next.selection = null;
      }
      return { doc: next, changed: true, result: { ok: true } };
    }

    case "set_selection": {
      next.selection = cmd.rect
        ? clampSelectionToDoc(cmd.rect, next.width, next.height)
        : null;
      return {
        doc: next,
        changed: false,
        result: { ok: true, selection: next.selection },
      };
    }

    case "select_all": {
      next.selection = {
        x: 0,
        y: 0,
        width: next.width,
        height: next.height,
        inverted: false,
      };
      return {
        doc: next,
        changed: false,
        result: { ok: true, selection: next.selection },
      };
    }

    case "invert_selection": {
      if (next.selection) {
        next.selection = {
          ...next.selection,
          inverted: !next.selection.inverted,
        };
      }
      return {
        doc: next,
        changed: false,
        result: { ok: true, selection: next.selection },
      };
    }

    case "clear_selection": {
      const layer = findBitmapLayer(next, cmd.layerId);
      assertLayerUnlocked(layer);
      const sel = cmd.rect
        ? clampSelectionToDoc(cmd.rect, next.width, next.height)
        : next.selection;
      if (!sel) {
        throw new Error("No active selection to clear.");
      }
      const pixelsCleared = clearSelectedDocPixels(
        layer,
        next.width,
        next.height,
        sel,
      );
      if (pixelsCleared === 0) {
        return { doc, changed: false, result: { ok: true, pixelsCleared: 0 } };
      }
      return {
        doc: next,
        changed: true,
        result: { ok: true, layerId: layer.id, pixelsCleared },
      };
    }

    case "fill_selection": {
      const layer = findBitmapLayer(next, cmd.layerId);
      assertLayerUnlocked(layer);
      const sel = cmd.rect
        ? clampSelectionToDoc(cmd.rect, next.width, next.height)
        : next.selection;
      if (!sel) {
        throw new Error("No active selection to fill.");
      }
      const targetRect = sel.inverted
        ? { x: 0, y: 0, width: next.width, height: next.height }
        : sel;
      ensureLayerCoversDocRect(layer, targetRect);
      const fill = parseHexColor(cmd.color || "#38bdf8");
      const ox = layer.offsetX || 0;
      const oy = layer.offsetY || 0;
      let pixelsFilled = 0;

      for (
        let docY = targetRect.y;
        docY < targetRect.y + targetRect.height;
        docY++
      ) {
        const ly = docY - oy;
        for (
          let docX = targetRect.x;
          docX < targetRect.x + targetRect.width;
          docX++
        ) {
          if (!isDocPointSelected(docX, docY, sel)) continue;
          const lx = docX - ox;
          const i = (ly * layer.width + lx) * 4;
          if (
            layer.pixels[i] !== fill.r ||
            layer.pixels[i + 1] !== fill.g ||
            layer.pixels[i + 2] !== fill.b ||
            layer.pixels[i + 3] !== fill.a
          ) {
            layer.pixels[i] = fill.r;
            layer.pixels[i + 1] = fill.g;
            layer.pixels[i + 2] = fill.b;
            layer.pixels[i + 3] = fill.a;
            pixelsFilled++;
          }
        }
      }
      if (pixelsFilled === 0) {
        return { doc, changed: false, result: { ok: true, pixelsFilled: 0 } };
      }
      return {
        doc: next,
        changed: true,
        result: { ok: true, layerId: layer.id, pixelsFilled },
      };
    }

    case "cut_selection": {
      const layer = findBitmapLayer(next, cmd.layerId);
      assertLayerUnlocked(layer);
      const sel = cmd.rect
        ? clampSelectionToDoc(cmd.rect, next.width, next.height)
        : next.selection;
      const clipboard = extractSelectionPixels(next, layer.id, {
        merged: false,
        rect: cmd.rect,
      });
      const pixelsCleared = clearSelectedDocPixels(
        layer,
        next.width,
        next.height,
        sel,
      );
      return {
        doc: pixelsCleared > 0 ? next : doc,
        changed: pixelsCleared > 0,
        result: { ok: true, layerId: layer.id, clipboard, pixelsCleared },
      };
    }

    case "paste_pixels": {
      const clip = cmd.clipboard;
      if (
        !clip ||
        !clip.pixels ||
        typeof clip.pixels.length !== "number" ||
        clip.width < 1 ||
        clip.height < 1
      ) {
        throw new Error("Paste requires valid clipboard pixel data.");
      }
      const clipPixels =
        clip.pixels instanceof Uint8ClampedArray
          ? new Uint8ClampedArray(clip.pixels)
          : new Uint8ClampedArray(clip.pixels);

      /** @type {number} */
      let targetX;
      /** @type {number} */
      let targetY;
      if (Number.isFinite(cmd.x)) {
        targetX = Math.round(cmd.x);
      } else if (next.selection && !next.selection.inverted) {
        targetX = Math.round(
          next.selection.x +
            Math.max(0, Math.floor((next.selection.width - clip.width) / 2)),
        );
      } else {
        targetX = Math.round(clip.sourceX || 0);
      }

      if (Number.isFinite(cmd.y)) {
        targetY = Math.round(cmd.y);
      } else if (next.selection && !next.selection.inverted) {
        targetY = Math.round(
          next.selection.y +
            Math.max(0, Math.floor((next.selection.height - clip.height) / 2)),
        );
      } else {
        targetY = Math.round(clip.sourceY || 0);
      }

      const mode = cmd.mode === "into_layer" ? "into_layer" : "new_layer";
      if (mode === "new_layer") {
        const layer = createBitmapLayer({
          id: cmd.id,
          name: cmd.name || "Pasted Layer",
          width: clip.width,
          height: clip.height,
          offsetX: targetX,
          offsetY: targetY,
          pixels: clipPixels,
        });
        const afterIdx = next.layers.findIndex(
          (l) => l.id === (cmd.afterLayerId || cmd.layerId),
        );
        if (afterIdx !== -1) {
          next.layers.splice(afterIdx + 1, 0, layer);
        } else {
          next.layers.push(layer);
        }
        next.selection = null;
        return {
          doc: next,
          changed: true,
          result: { ok: true, layer },
        };
      }

      const layer = findBitmapLayer(next, cmd.layerId);
      assertLayerUnlocked(layer);
      const px0 = clamp(targetX, 0, next.width);
      const py0 = clamp(targetY, 0, next.height);
      const px1 = clamp(targetX + clip.width, 0, next.width);
      const py1 = clamp(targetY + clip.height, 0, next.height);
      let rx0 = px0;
      let ry0 = py0;
      let rx1 = px1;
      let ry1 = py1;
      if (next.selection && !next.selection.inverted) {
        rx0 = Math.max(rx0, next.selection.x);
        ry0 = Math.max(ry0, next.selection.y);
        rx1 = Math.min(rx1, next.selection.x + next.selection.width);
        ry1 = Math.min(ry1, next.selection.y + next.selection.height);
      }
      if (rx1 <= rx0 || ry1 <= ry0) {
        return { doc, changed: false, result: { ok: true, pixelsPasted: 0 } };
      }

      ensureLayerCoversDocRect(layer, {
        x: rx0,
        y: ry0,
        width: rx1 - rx0,
        height: ry1 - ry0,
      });
      const ox = layer.offsetX || 0;
      const oy = layer.offsetY || 0;
      let pixelsPasted = 0;

      for (let docY = ry0; docY < ry1; docY++) {
        const cy = docY - targetY;
        const ly = docY - oy;
        for (let docX = rx0; docX < rx1; docX++) {
          if (
            next.selection &&
            !isDocPointSelected(docX, docY, next.selection)
          ) {
            continue;
          }
          const cx = docX - targetX;
          const si = (cy * clip.width + cx) * 4;
          if (clipPixels[si + 3] === 0) continue;
          const lx = docX - ox;
          const di = (ly * layer.width + lx) * 4;
          const mixed = blendPixel(
            [
              layer.pixels[di],
              layer.pixels[di + 1],
              layer.pixels[di + 2],
              layer.pixels[di + 3],
            ],
            [
              clipPixels[si],
              clipPixels[si + 1],
              clipPixels[si + 2],
              clipPixels[si + 3],
            ],
            "normal",
            1,
          );
          layer.pixels[di] = mixed[0];
          layer.pixels[di + 1] = mixed[1];
          layer.pixels[di + 2] = mixed[2];
          layer.pixels[di + 3] = mixed[3];
          pixelsPasted++;
        }
      }
      if (pixelsPasted === 0) {
        return { doc, changed: false, result: { ok: true, pixelsPasted: 0 } };
      }
      return {
        doc: next,
        changed: true,
        result: { ok: true, layerId: layer.id, pixelsPasted },
      };
    }

    case "adjust_levels":
    case "desaturate": {
      const layer = findBitmapLayer(next, cmd.layerId);
      assertLayerUnlocked(layer);
      layer.pixels = applyLevelsAndDesaturate(layer.pixels, {
        black: cmd.black ?? 0,
        white: cmd.white ?? 255,
        gamma: cmd.gamma ?? 1,
        desaturate: cmd.type === "desaturate" ? true : Boolean(cmd.desaturate),
        invert: Boolean(cmd.invert),
        width: layer.width,
        height: layer.height,
        offsetX: layer.offsetX || 0,
        offsetY: layer.offsetY || 0,
        selection: next.selection,
      });
      return {
        doc: next,
        changed: true,
        result: { ok: true, layerId: layer.id },
      };
    }

    default:
      throw new Error(`Unknown bitmap command type: ${cmd.type}`);
  }
}
