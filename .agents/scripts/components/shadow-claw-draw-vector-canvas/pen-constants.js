/**
 * .agents/scripts/components/shadow-claw-draw-vector-canvas/pen-constants.js
 */

/**
 * Maximum delay (ms) between taps to treat them as a double-tap ending the Pen path.
 * @type {number}
 */
export const PEN_DOUBLE_TAP_MS = 400;

/**
 * Maximum pointer travel (px) between taps to qualify as a double-tap.
 * @type {number}
 */
export const PEN_DOUBLE_TAP_DIST_PX = 28;

/**
 * Distance threshold (document px) treating a new point as coincident with the last node.
 * @type {number}
 */
export const PEN_COINCIDENT_NODE_EPSILON = 2;
