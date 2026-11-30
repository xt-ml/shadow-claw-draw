/**
 * .agents/scripts/components/types.js
 *
 * Shared UI component JSDoc type definitions for ShadowClaw Draw custom elements.
 * Modeled after `shadow-claw/src/components/types.ts` using pure JavaScript JSDoc.
 */

/**
 * @import {
 *   AnimationMode,
 *   BitmapToolId,
 *   FilterNumericKey,
 *   VectorToolId,
 * } from "../types.js"
 */

/**
 * Supported toolbox display modes.
 * @typedef {"vector" | "bitmap"} ToolboxMode
 */

/**
 * Single button descriptor rendered by `<shadow-claw-draw-toolbox>`.
 * @typedef {object} ToolboxItem
 * @property {VectorToolId | BitmapToolId} id
 * @property {string} label
 * @property {string} shortLabel
 * @property {string} shortcut
 * @property {string} svgPath
 */

/**
 * Sub-slider descriptor for the composite drop-shadow filter control group.
 * @typedef {object} FilterSubControlDescriptor
 * @property {"shadowX" | "shadowY" | "shadowBlur"} key
 * @property {string} subLabel
 * @property {number} val
 * @property {number} min
 * @property {number} max
 * @property {number} step
 * @property {number} def
 * @property {string} unit
 * @property {string} formatted
 */

/**
 * Filter panel control descriptor returned by `getFilterControlDescriptors`.
 * @typedef {object} FilterControlDescriptor
 * @property {string} key
 * @property {string} label
 * @property {boolean} isShadowGroup
 * @property {string} [shadowColor]
 * @property {FilterSubControlDescriptor[]} [subControls]
 * @property {number} [val]
 * @property {number} [min]
 * @property {number} [max]
 * @property {number} [step]
 * @property {number} [def]
 * @property {string} [unit]
 * @property {string} [formatted]
 */

/**
 * Responsive breakpoint classification for workbench layouts.
 * @typedef {"mobile" | "tablet" | "desktop"} ResponsiveLayoutMode
 */

/**
 * Active mobile drawer pane in Vector Studio.
 * @typedef {"none" | "layers" | "inspector"} VectorMobileDrawer
 */

/**
 * Active mobile drawer pane in Bitmap Studio.
 * @typedef {"none" | "layers" | "filters"} BitmapMobileDrawer
 */

/**
 * Active mobile drawer pane in Animation Studio.
 * @typedef {"none" | "export" | "capture"} AnimationMobileDrawer
 */

/**
 * Responsive layout configuration resolved by `resolveDrawResponsiveLayout`.
 * @typedef {object} DrawResponsiveLayout
 * @property {ResponsiveLayoutMode} tier
 * @property {boolean} showToolbox
 * @property {boolean} showCanvas
 * @property {boolean} showLayers
 * @property {boolean} showInspector
 */

/**
 * Responsive layout configuration resolved by `resolveBitmapResponsiveLayout`.
 * @typedef {object} BitmapResponsiveLayout
 * @property {ResponsiveLayoutMode} tier
 * @property {boolean} showToolbox
 * @property {boolean} showCanvas
 * @property {boolean} showLayers
 * @property {boolean} showFilters
 */

/**
 * Responsive layout configuration resolved by `resolveAnimationResponsiveLayout`.
 * @typedef {object} AnimationResponsiveLayout
 * @property {ResponsiveLayoutMode} tier
 * @property {boolean} showToolbox
 * @property {boolean} showStage
 * @property {boolean} showTimeline
 * @property {boolean} showLayers
 * @property {boolean} showRight
 */

/**
 * Options for `computeWorkspaceGridColumns`.
 * @typedef {object} WorkspaceGridColumnsOptions
 * @property {boolean} [showToolbox]
 * @property {boolean} [showLayers]
 * @property {boolean} [showSecondary]
 * @property {string} [toolboxTrack]
 * @property {string} [layersVar]
 * @property {string} [secondaryVar]
 */

/**
 * Viewport container dimensions used for canvas fit-scale math.
 * @typedef {{ width: number, height: number }} ViewportSize
 */

/**
 * Marquee selection box coordinates in SVG/canvas space.
 * @typedef {{ x: number, y: number, width: number, height: number }} MarqueeSelectionRect
 */

/**
 * Delta emitted when nudging vector selections via keyboard arrow keys.
 * @typedef {{ dx: number, dy: number }} KeyboardNudgeDelta
 */

/**
 * Ephemeral state tracked while building a Bezier path with the Pen tool.
 * @typedef {object} PenPointerState
 * @property {number} lastClickAt
 * @property {number} lastClickX
 * @property {number} lastClickY
 * @property {boolean} isOpen
 * @property {boolean} isDraggingHandle
 */

/**
 * Action decision returned by `processPenPointerDown`.
 * @typedef {object} PenPointerDownResult
 * @property {"start" | "add" | "close" | "finish"} action
 * @property {boolean} closed
 * @property {number} lastClickAt
 * @property {number} lastClickX
 * @property {number} lastClickY
 */

/**
 * Custom event detail emitted by `<shadow-claw-resize-handle>`.
 * @typedef {object} ResizeHandleCustomEventDetail
 * @property {number} value
 * @property {number} [delta]
 * @property {number} [rawDelta]
 * @property {"vertical" | "horizontal"} orientation
 * @property {boolean} invert
 */

/**
 * Numeric filter update detail for bitmap filter panel events.
 * @typedef {object} FilterPanelChangeDetail
 * @property {FilterNumericKey} key
 * @property {number} value
 */

/**
 * Studio identifier accepted by workbench page navigation.
 * @typedef {AnimationMode | "vector" | "bitmap" | "animation"} StudioNavTarget
 */

export {};
