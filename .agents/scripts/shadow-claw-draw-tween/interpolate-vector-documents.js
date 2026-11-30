/**
 * .agents/scripts/shadow-claw-draw-tween/interpolate-vector-documents.js
 */

/** @import { Point2D, TweenEasing, VectorDocument, VectorElement } from "../types.js" */

import { roundNum } from "../shadow-claw-draw-schema/round-num.js";
import { deepClone } from "../shadow-claw-draw-schema/deep-clone.js";
import { evaluateEasing } from "./evaluate-easing.js";
import { lerp } from "./lerp.js";
import { sampleTrajectoryPath } from "./sample-trajectory-path.js";
import { interpolateVectorElement } from "./interpolate-vector-element.js";

/**
 * Interpolate two Vector Studio documents at normalized time t in [0, 1].
 * @param {VectorDocument} docA
 * @param {VectorDocument} docB
 * @param {number} t
 * @param {{ easing?: TweenEasing | string, trajectoryPath?: string, equidistant?: boolean }} [options]
 * @returns {VectorDocument}
 */
export function interpolateVectorDocuments(
  docA,
  docB,
  t,
  { easing = "linear", trajectoryPath = "", equidistant = true } = {},
) {
  const u = evaluateEasing(t, easing);
  const out = deepClone(docA);

  /** @type {Point2D | null} */
  let trajectoryOffset = null;
  if (trajectoryPath) {
    const p0 = sampleTrajectoryPath(trajectoryPath, 0, equidistant);
    const pu = sampleTrajectoryPath(trajectoryPath, u, equidistant);
    const p1 = sampleTrajectoryPath(trajectoryPath, 1, equidistant);
    // Offset relative to straight-line interpolation between trajectory endpoints
    const linearX = lerp(p0.x, p1.x, u);
    const linearY = lerp(p0.y, p1.y, u);
    trajectoryOffset = {
      x: roundNum(pu.x - linearX),
      y: roundNum(pu.y - linearY),
    };
  }

  /** @type {Map<string, VectorElement>} */
  const byIdB = new Map();
  for (const layer of docB?.layers || []) {
    for (const item of layer.items || []) {
      byIdB.set(item.id, item);
    }
  }
  /** @type {Set<string>} */
  const seenIds = new Set();

  out.layers = (docA?.layers || []).map((layerA, lIdx) => {
    const layerB = docB?.layers?.[lIdx];
    /** @type {VectorElement[]} */
    const items = [];
    for (const elA of layerA.items || []) {
      seenIds.add(elA.id);
      const elB = byIdB.get(elA.id);
      if (elB) {
        items.push(interpolateVectorElement(elA, elB, u, { trajectoryOffset }));
      } else {
        const fade = deepClone(elA);
        fade.opacity = roundNum((elA.opacity ?? 1) * (1 - u));
        items.push(fade);
      }
    }
    if (layerB) {
      for (const elB of layerB.items || []) {
        if (!seenIds.has(elB.id)) {
          seenIds.add(elB.id);
          const fadeIn = deepClone(elB);
          fadeIn.opacity = roundNum((elB.opacity ?? 1) * u);
          items.push(fadeIn);
        }
      }
    }
    return {
      ...layerA,
      opacity: layerB
        ? roundNum(lerp(layerA.opacity ?? 1, layerB.opacity ?? 1, u))
        : layerA.opacity,
      items,
    };
  });

  return out;
}
