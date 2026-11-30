/**
 * .agents/scripts/shadow-claw-draw-vector/apply-vector-command.js
 */

/**
 * @import {
 *   VectorCommand,
 *   VectorCommandResult,
 *   VectorDocument,
 *   VectorElement,
 *   VectorLayer,
 * } from "../types.js"
 */

/**
 * Location record for a resolved element inside a vector document.
 * @typedef {object} ElementLocation
 * @property {VectorLayer} layer
 * @property {VectorElement[]} items
 * @property {number} index
 * @property {VectorElement} element
 * @property {VectorElement} [parentGroup]
 */

import {
  MIN_CANVAS_SIZE,
  MAX_CANVAS_SIZE,
  BLEND_MODES,
} from "../shadow-claw-draw-schema/constants.js";
import { clamp } from "../shadow-claw-draw-schema/clamp.js";
import { roundNum } from "../shadow-claw-draw-schema/round-num.js";
import { createUid } from "../shadow-claw-draw-schema/create-uid.js";
import { deepClone } from "../shadow-claw-draw-schema/deep-clone.js";
import { nodesToPathData } from "./nodes-to-path-data.js";
import { pathDataToNodes } from "./path-data-to-nodes.js";
import { createVectorLayer } from "./create-vector-layer.js";
import { normalizeVectorElement } from "./normalize-vector-element.js";
import { computeElementBBox } from "./compute-element-bbox.js";
import { computeSelectionBBox } from "./compute-selection-bbox.js";
import { translateElement } from "./translate-element.js";

/**
 * Locates an element by ID inside top-level layers or first-level groups.
 * @param {VectorDocument} doc
 * @param {string} id
 * @returns {ElementLocation | null}
 */
function findElementLocation(doc, id) {
  for (const layer of doc.layers) {
    const idx = layer.items.findIndex((item) => item.id === id);
    if (idx !== -1) {
      return {
        layer,
        items: layer.items,
        index: idx,
        element: layer.items[idx],
      };
    }
    for (const item of layer.items) {
      if (item.type === "group" && Array.isArray(item.children)) {
        const cIdx = item.children.findIndex((c) => c.id === id);
        if (cIdx !== -1) {
          return {
            layer,
            items: item.children,
            index: cIdx,
            element: item.children[cIdx],
            parentGroup: item,
          };
        }
      }
    }
  }
  return null;
}

/**
 * Throws if the target layer is locked.
 * @param {VectorLayer | null | undefined} layer
 * @returns {void}
 */
function assertLayerUnlocked(layer) {
  if (layer && layer.locked) {
    throw new Error(`Layer "${layer.name}" (${layer.id}) is locked.`);
  }
}

/**
 * Pure transactional reducer for all Vector Document edits.
 * @param {VectorDocument} doc
 * @param {VectorCommand} cmd
 * @returns {VectorCommandResult}
 */
export function applyVectorCommand(doc, cmd) {
  if (!doc || typeof doc !== "object") {
    throw new Error("Invalid vector document.");
  }
  if (!cmd || !cmd.type) {
    throw new Error("Command must specify type.");
  }

  const next = deepClone(doc);

  switch (cmd.type) {
    case "set_canvas": {
      if (cmd.width !== undefined) {
        next.width = clamp(cmd.width, MIN_CANVAS_SIZE, MAX_CANVAS_SIZE);
        next.viewBox.width = next.width;
      }
      if (cmd.height !== undefined) {
        next.height = clamp(cmd.height, MIN_CANVAS_SIZE, MAX_CANVAS_SIZE);
        next.viewBox.height = next.height;
      }
      if (cmd.background !== undefined) {
        next.background = String(cmd.background);
      }
      if (cmd.name !== undefined) {
        next.name = String(cmd.name);
      }
      return { doc: next, changed: true, result: { ok: true } };
    }

    case "add_layer": {
      const layer = createVectorLayer({
        id: cmd.id,
        name: cmd.name || `Layer ${next.layers.length + 1}`,
        opacity: cmd.opacity ?? 1,
        blendMode: cmd.blendMode || "normal",
      });
      next.layers.push(layer);
      return { doc: next, changed: true, result: { ok: true, layer } };
    }

    case "remove_layer": {
      if (next.layers.length <= 1) {
        throw new Error("Cannot remove the last remaining vector layer.");
      }
      const idx = next.layers.findIndex((l) => l.id === cmd.layerId);
      if (idx === -1) throw new Error(`Layer not found: ${cmd.layerId}`);
      const [removed] = next.layers.splice(idx, 1);
      return {
        doc: next,
        changed: true,
        result: { ok: true, removedId: removed.id },
      };
    }

    case "update_layer": {
      const layer = next.layers.find((l) => l.id === cmd.layerId);
      if (!layer) throw new Error(`Layer not found: ${cmd.layerId}`);
      const p = cmd.patch || {};
      if (p.name !== undefined) layer.name = String(p.name);
      if (p.visible !== undefined) layer.visible = Boolean(p.visible);
      if (p.locked !== undefined) layer.locked = Boolean(p.locked);
      if (p.opacity !== undefined) layer.opacity = clamp(p.opacity, 0, 1);
      if (p.blendMode !== undefined && BLEND_MODES.includes(p.blendMode)) {
        layer.blendMode = p.blendMode;
      }
      return { doc: next, changed: true, result: { ok: true, layer } };
    }

    case "reorder_layer": {
      const from = next.layers.findIndex((l) => l.id === cmd.layerId);
      if (from === -1) throw new Error(`Layer not found: ${cmd.layerId}`);
      const to = clamp(Math.round(cmd.toIndex), 0, next.layers.length - 1);
      const [layer] = next.layers.splice(from, 1);
      next.layers.splice(to, 0, layer);
      return { doc: next, changed: true, result: { ok: true } };
    }

    case "add_element": {
      const targetLayer =
        (cmd.layerId && next.layers.find((l) => l.id === cmd.layerId)) ||
        next.layers[0];
      if (!targetLayer) throw new Error("No layer available.");
      assertLayerUnlocked(targetLayer);
      const element = normalizeVectorElement(cmd.element);
      targetLayer.items.push(element);
      return {
        doc: next,
        changed: true,
        result: { ok: true, element, layerId: targetLayer.id },
      };
    }

    case "update_element": {
      const loc = findElementLocation(next, cmd.id);
      if (!loc) throw new Error(`Element not found: ${cmd.id}`);
      assertLayerUnlocked(loc.layer);
      if (loc.element.locked && cmd.patch?.locked !== false) {
        throw new Error(`Element "${loc.element.id}" is locked.`);
      }
      const merged = normalizeVectorElement({
        ...loc.element,
        ...(cmd.patch || {}),
        id: loc.element.id,
        type: loc.element.type,
        transform: {
          ...(loc.element.transform || {}),
          ...(cmd.patch?.transform || {}),
        },
      });
      loc.items[loc.index] = merged;
      return {
        doc: next,
        changed: true,
        result: { ok: true, element: merged },
      };
    }

    case "delete_elements": {
      const ids = new Set(
        Array.isArray(cmd.ids) ? cmd.ids : [cmd.id].filter(Boolean),
      );
      /** @type {string[]} */
      const deleted = [];
      for (const layer of next.layers) {
        if (layer.items.some((it) => ids.has(it.id))) {
          assertLayerUnlocked(layer);
        }
        layer.items = layer.items.filter((it) => {
          if (ids.has(it.id)) {
            deleted.push(it.id);
            return false;
          }
          return true;
        });
      }
      return {
        doc: next,
        changed: deleted.length > 0,
        result: { ok: true, deleted },
      };
    }

    case "duplicate_elements": {
      const ids = Array.isArray(cmd.ids) ? cmd.ids : [cmd.id].filter(Boolean);
      const ox = Number(cmd.offsetX ?? 16) || 0;
      const oy = Number(cmd.offsetY ?? 16) || 0;
      /** @type {string[]} */
      const newIds = [];
      for (const id of ids) {
        const loc = findElementLocation(next, id);
        if (!loc) continue;
        assertLayerUnlocked(loc.layer);
        const clone = deepClone(loc.element);
        clone.id = createUid("el");
        if (clone.type === "group" && Array.isArray(clone.children)) {
          clone.children = clone.children.map((c) => ({
            ...c,
            id: createUid("el"),
          }));
        }
        translateElement(clone, ox, oy);
        loc.items.splice(loc.index + 1, 0, clone);
        newIds.push(clone.id);
      }
      return {
        doc: next,
        changed: newIds.length > 0,
        result: { ok: true, ids: newIds },
      };
    }

    case "reorder_z": {
      const ids = new Set(
        Array.isArray(cmd.ids) ? cmd.ids : [cmd.id].filter(Boolean),
      );
      const action = cmd.action || "bring_to_front";
      let changed = false;
      for (const layer of next.layers) {
        if (!layer.items.some((it) => ids.has(it.id))) continue;
        assertLayerUnlocked(layer);
        const items = layer.items;
        if (action === "bring_to_front") {
          const keep = items.filter((it) => !ids.has(it.id));
          const move = items.filter((it) => ids.has(it.id));
          layer.items = keep.concat(move);
          changed = true;
        } else if (action === "send_to_back") {
          const keep = items.filter((it) => !ids.has(it.id));
          const move = items.filter((it) => ids.has(it.id));
          layer.items = move.concat(keep);
          changed = true;
        } else if (action === "step_forward") {
          for (let i = items.length - 2; i >= 0; i--) {
            if (ids.has(items[i].id) && !ids.has(items[i + 1].id)) {
              [items[i], items[i + 1]] = [items[i + 1], items[i]];
              changed = true;
            }
          }
        } else if (action === "step_backward") {
          for (let i = 1; i < items.length; i++) {
            if (ids.has(items[i].id) && !ids.has(items[i - 1].id)) {
              [items[i - 1], items[i]] = [items[i], items[i - 1]];
              changed = true;
            }
          }
        }
      }
      return { doc: next, changed, result: { ok: true } };
    }

    case "group_elements": {
      const ids = Array.isArray(cmd.ids) ? cmd.ids : [];
      if (ids.length < 2) throw new Error("Need at least 2 elements to group.");
      const idSet = new Set(ids);
      /** @type {VectorLayer | null} */
      let targetLayer = null;
      /** @type {VectorElement[]} */
      const children = [];
      let insertIndex = 0;

      for (const layer of next.layers) {
        const matched = layer.items.filter((it) => idSet.has(it.id));
        if (matched.length > 0) {
          assertLayerUnlocked(layer);
          if (!targetLayer) targetLayer = layer;
          insertIndex = Math.max(
            insertIndex,
            layer.items.findIndex((it) => idSet.has(it.id)),
          );
          children.push(...matched);
          layer.items = layer.items.filter((it) => !idSet.has(it.id));
        }
      }
      if (!targetLayer || children.length < 2) {
        throw new Error("Could not find elements to group.");
      }
      const groupEl = normalizeVectorElement({
        type: "group",
        name: cmd.name || "Group",
        children,
      });
      targetLayer.items.splice(
        Math.min(insertIndex, targetLayer.items.length),
        0,
        groupEl,
      );
      return { doc: next, changed: true, result: { ok: true, group: groupEl } };
    }

    case "ungroup_element": {
      const loc = findElementLocation(next, cmd.id);
      if (!loc || loc.element.type !== "group") {
        throw new Error(`Group not found: ${cmd.id}`);
      }
      assertLayerUnlocked(loc.layer);
      const tx = Number(loc.element.transform?.tx ?? 0) || 0;
      const ty = Number(loc.element.transform?.ty ?? 0) || 0;
      const children = (loc.element.children || []).map((c) =>
        translateElement(c, tx, ty),
      );
      loc.items.splice(loc.index, 1, ...children);
      return {
        doc: next,
        changed: true,
        result: { ok: true, ids: children.map((c) => c.id) },
      };
    }

    case "update_path_nodes": {
      const loc = findElementLocation(next, cmd.id);
      if (!loc || loc.element.type !== "path") {
        throw new Error(`Path element not found: ${cmd.id}`);
      }
      assertLayerUnlocked(loc.layer);
      const el = loc.element;
      if (!Array.isArray(el.nodes) || el.nodes.length === 0) {
        const parsed = pathDataToNodes(el.d);
        el.nodes = parsed.nodes;
        el.closed = parsed.closed;
      }
      const nodes = el.nodes;

      if (cmd.action === "move_node") {
        const n = nodes[cmd.nodeIndex];
        if (!n) throw new Error(`Invalid nodeIndex: ${cmd.nodeIndex}`);
        const dx = roundNum(cmd.x) - n.x;
        const dy = roundNum(cmd.y) - n.y;
        n.x = roundNum(cmd.x);
        n.y = roundNum(cmd.y);
        if (n.handleIn) {
          n.handleIn = {
            x: roundNum(n.handleIn.x + dx),
            y: roundNum(n.handleIn.y + dy),
          };
        }
        if (n.handleOut) {
          n.handleOut = {
            x: roundNum(n.handleOut.x + dx),
            y: roundNum(n.handleOut.y + dy),
          };
        }
      } else if (cmd.action === "move_handle") {
        const n = nodes[cmd.nodeIndex];
        if (!n) throw new Error(`Invalid nodeIndex: ${cmd.nodeIndex}`);
        const which = cmd.which === "handleIn" ? "handleIn" : "handleOut";
        const other = which === "handleIn" ? "handleOut" : "handleIn";
        const hx = roundNum(cmd.x);
        const hy = roundNum(cmd.y);
        n[which] = { x: hx, y: hy };

        if (n.mode === "symmetric") {
          n[other] = { x: roundNum(2 * n.x - hx), y: roundNum(2 * n.y - hy) };
        } else if (n.mode === "smooth") {
          const dx = hx - n.x;
          const dy = hy - n.y;
          const mag = Math.hypot(dx, dy);
          if (mag > 0.0001) {
            const oldOther = n[other];
            const oppLen = oldOther
              ? Math.hypot(oldOther.x - n.x, oldOther.y - n.y)
              : mag;
            n[other] = {
              x: roundNum(n.x - (dx / mag) * oppLen),
              y: roundNum(n.y - (dy / mag) * oppLen),
            };
          }
        }
      } else if (cmd.action === "insert_node") {
        const i = clamp(cmd.afterIndex ?? 0, 0, Math.max(0, nodes.length - 1));
        const a = nodes[i];
        const b = nodes[(i + 1) % nodes.length];
        if (!a || !b) throw new Error("Cannot insert node into empty path.");
        const midX = roundNum((a.x + b.x) / 2);
        const midY = roundNum((a.y + b.y) / 2);
        nodes.splice(i + 1, 0, {
          x: midX,
          y: midY,
          handleIn: null,
          handleOut: null,
          mode: "cusp",
        });
      } else if (cmd.action === "delete_node") {
        if (nodes.length <= 2)
          throw new Error("Path must keep at least 2 nodes.");
        nodes.splice(cmd.nodeIndex, 1);
      } else if (cmd.action === "toggle_close") {
        el.closed = !el.closed;
      } else if (cmd.action === "set_node_mode") {
        const n = nodes[cmd.nodeIndex];
        if (n && ["cusp", "smooth", "symmetric"].includes(cmd.mode)) {
          n.mode = cmd.mode;
        }
      }

      el.d = nodesToPathData(el.nodes, Boolean(el.closed));
      return { doc: next, changed: true, result: { ok: true, element: el } };
    }

    case "align_elements": {
      const ids = Array.isArray(cmd.ids) ? cmd.ids : [];
      const locs = /** @type {ElementLocation[]} */ (
        ids.map((id) => findElementLocation(next, id)).filter(Boolean)
      );
      if (locs.length === 0)
        return { doc: next, changed: false, result: { ok: true } };
      for (const loc of locs) assertLayerUnlocked(loc.layer);

      const rel = cmd.relativeTo === "canvas" ? "canvas" : "selection";
      const refBox =
        rel === "canvas"
          ? { x: 0, y: 0, width: next.width, height: next.height }
          : computeSelectionBBox(locs.map((l) => l.element));

      const align = cmd.align || "left";
      for (const loc of locs) {
        const b = computeElementBBox(loc.element);
        let dx = 0;
        let dy = 0;
        if (align === "left") dx = refBox.x - b.x;
        else if (align === "center")
          dx = refBox.x + refBox.width / 2 - (b.x + b.width / 2);
        else if (align === "right")
          dx = refBox.x + refBox.width - (b.x + b.width);
        else if (align === "top") dy = refBox.y - b.y;
        else if (align === "middle")
          dy = refBox.y + refBox.height / 2 - (b.y + b.height / 2);
        else if (align === "bottom")
          dy = refBox.y + refBox.height - (b.y + b.height);
        translateElement(loc.element, roundNum(dx), roundNum(dy));
      }
      return { doc: next, changed: true, result: { ok: true } };
    }

    case "distribute_elements": {
      const ids = Array.isArray(cmd.ids) ? cmd.ids : [];
      const locs = /** @type {ElementLocation[]} */ (
        ids.map((id) => findElementLocation(next, id)).filter(Boolean)
      );
      if (locs.length < 3)
        return { doc: next, changed: false, result: { ok: true } };
      for (const loc of locs) assertLayerUnlocked(loc.layer);

      const axis = cmd.axis === "vertical" ? "vertical" : "horizontal";
      const entries = locs
        .map((loc) => ({ loc, box: computeElementBBox(loc.element) }))
        .sort((a, b) =>
          axis === "horizontal" ? a.box.x - b.box.x : a.box.y - b.box.y,
        );

      const first = entries[0].box;
      const last = entries[entries.length - 1].box;

      if (axis === "horizontal") {
        const totalSpan = last.x + last.width - first.x;
        const sumWidths = entries.reduce((sum, e) => sum + e.box.width, 0);
        const gap = (totalSpan - sumWidths) / (entries.length - 1);
        let cursor = first.x + first.width + gap;
        for (let i = 1; i < entries.length - 1; i++) {
          const dx = cursor - entries[i].box.x;
          translateElement(entries[i].loc.element, roundNum(dx), 0);
          cursor += entries[i].box.width + gap;
        }
      } else {
        const totalSpan = last.y + last.height - first.y;
        const sumHeights = entries.reduce((sum, e) => sum + e.box.height, 0);
        const gap = (totalSpan - sumHeights) / (entries.length - 1);
        let cursor = first.y + first.height + gap;
        for (let i = 1; i < entries.length - 1; i++) {
          const dy = cursor - entries[i].box.y;
          translateElement(entries[i].loc.element, 0, roundNum(dy));
          cursor += entries[i].box.height + gap;
        }
      }
      return { doc: next, changed: true, result: { ok: true } };
    }

    case "transform_elements": {
      const ids = Array.isArray(cmd.ids) ? cmd.ids : [cmd.id].filter(Boolean);
      const locs = /** @type {ElementLocation[]} */ (
        ids.map((id) => findElementLocation(next, id)).filter(Boolean)
      );
      if (locs.length === 0)
        return { doc: next, changed: false, result: { ok: true } };
      for (const loc of locs) assertLayerUnlocked(loc.layer);

      const dx = Number(cmd.dx ?? 0) || 0;
      const dy = Number(cmd.dy ?? 0) || 0;
      for (const loc of locs) {
        if (dx || dy) translateElement(loc.element, dx, dy);
        if (cmd.rotate !== undefined) {
          loc.element.transform = loc.element.transform || {
            tx: 0,
            ty: 0,
            rotate: 0,
            scaleX: 1,
            scaleY: 1,
          };
          loc.element.transform.rotate =
            ((loc.element.transform.rotate || 0) + Number(cmd.rotate || 0)) %
            360;
        }
        if (cmd.flipH) {
          loc.element.transform = loc.element.transform || {
            tx: 0,
            ty: 0,
            rotate: 0,
            scaleX: 1,
            scaleY: 1,
          };
          loc.element.transform.scaleX = -(loc.element.transform.scaleX || 1);
        }
        if (cmd.flipV) {
          loc.element.transform = loc.element.transform || {
            tx: 0,
            ty: 0,
            rotate: 0,
            scaleX: 1,
            scaleY: 1,
          };
          loc.element.transform.scaleY = -(loc.element.transform.scaleY || 1);
        }
        if (cmd.scaleX !== undefined && loc.element.type === "rect") {
          loc.element.width = Math.max(
            1,
            roundNum((loc.element.width ?? 0) * Number(cmd.scaleX)),
          );
        }
        if (cmd.scaleY !== undefined && loc.element.type === "rect") {
          loc.element.height = Math.max(
            1,
            roundNum((loc.element.height ?? 0) * Number(cmd.scaleY)),
          );
        }
      }
      return { doc: next, changed: true, result: { ok: true } };
    }

    default:
      throw new Error(`Unknown vector command type: ${cmd.type}`);
  }
}
