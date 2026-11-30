/**
 * .agents/scripts/components/shadow-claw-draw-vector-canvas/process-pen-pointer-down.js
 */

/** @import { BezierNode, Point2D } from "../../types.js" */

/**
 * Tap snapshot recorded between consecutive Pen tool pointer-down events.
 * @typedef {object} PenTapRecord
 * @property {number} timeStamp
 * @property {number} clientX
 * @property {number} clientY
 * @property {Point2D | null | undefined} [pt]
 */

import {
  PEN_DOUBLE_TAP_MS,
  PEN_DOUBLE_TAP_DIST_PX,
  PEN_COINCIDENT_NODE_EPSILON,
} from "./pen-constants.js";

/**
 * Evaluates a Pen tool pointer-down event, appending nodes or finishing the path on double-tap.
 * @param {{
 *   penNodes?: Array<BezierNode | Point2D>,
 *   pt?: Point2D | null,
 *   clientX?: number,
 *   clientY?: number,
 *   timeStamp?: number,
 *   detail?: number,
 *   lastTap?: PenTapRecord | null,
 * }} [params]
 * @returns {{ nextNodes: Array<BezierNode | Point2D>, shouldFinish: boolean, nextLastTap: PenTapRecord | null }}
 */
export function processPenPointerDown({
  penNodes = [],
  pt,
  clientX = 0,
  clientY = 0,
  timeStamp = 0,
  detail = 1,
  lastTap = null,
} = {}) {
  const nodes = [...penNodes];
  const now = Number(timeStamp) > 0 ? Number(timeStamp) : Date.now();
  const dt = lastTap ? now - lastTap.timeStamp : Infinity;
  const clientDist = lastTap
    ? Math.hypot(clientX - lastTap.clientX, clientY - lastTap.clientY)
    : Infinity;
  const lastNode = nodes.length > 0 ? nodes[nodes.length - 1] : null;
  const isCoincidentWithLastNode = Boolean(
    lastNode &&
    pt &&
    Math.hypot(pt.x - lastNode.x, pt.y - lastNode.y) <=
      PEN_COINCIDENT_NODE_EPSILON,
  );

  const isDoubleTap =
    (dt >= 0 &&
      dt <= PEN_DOUBLE_TAP_MS &&
      clientDist <= PEN_DOUBLE_TAP_DIST_PX) ||
    (Number(detail) >= 2 &&
      (clientDist <= PEN_DOUBLE_TAP_DIST_PX || isCoincidentWithLastNode));

  if (isDoubleTap) {
    if (nodes.length >= 2) {
      return {
        nextNodes: nodes,
        shouldFinish: true,
        nextLastTap: null,
      };
    }
    return {
      nextNodes: nodes,
      shouldFinish: false,
      nextLastTap: { timeStamp: now, clientX, clientY, pt },
    };
  }

  if (!isCoincidentWithLastNode && pt) {
    nodes.push({ x: pt.x, y: pt.y });
  }

  return {
    nextNodes: nodes,
    shouldFinish: false,
    nextLastTap: { timeStamp: now, clientX, clientY, pt },
  };
}
