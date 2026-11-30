/**
 * .agents/scripts/components/shadow-claw-draw-toolbox/get-toolbox-items-for-mode.js
 */

/** @import { ToolboxItem, ToolboxMode } from "../types.js" */

/**
 * Returns the ordered toolbox button definitions for Vector or Bitmap Studio.
 * @param {ToolboxMode} [mode]
 * @returns {ToolboxItem[]}
 */
export function getToolboxItemsForMode(mode = "vector") {
  if (mode === "bitmap") {
    return [
      {
        id: "brush",
        label: "Paintbrush",
        shortLabel: "Brush",
        shortcut: "B",
        svgPath:
          '<path d="M11 2l3 3-7 7-3-3z"/><path d="M4 12c-1.5.5-2 2-2 3 1.5 0 3-.5 3.5-2z"/>',
      },
      {
        id: "pencil",
        label: "Hard Pencil",
        shortLabel: "Pencil",
        shortcut: "N",
        svgPath: '<path d="M12 2l2 2-8 8-3 1 1-3z"/>',
      },
      {
        id: "eraser",
        label: "Eraser",
        shortLabel: "Eraser",
        shortcut: "E",
        svgPath: '<path d="M6 13h8"/><path d="M3 10l5-6 5 5-4 4H5z"/>',
      },
      {
        id: "fill",
        label: "Bucket Fill",
        shortLabel: "Fill",
        shortcut: "G",
        svgPath:
          '<path d="M3 8l5-5 5 5-5 5z"/><path d="M13 10c1 1.5 1.5 2.5 1.5 3.2a1.5 1.5 0 0 1-3 0c0-.7.5-1.7 1.5-3.2z"/>',
      },
      {
        id: "select",
        label: "Rect Select & Crop",
        shortLabel: "Select",
        shortcut: "M",
        svgPath:
          '<rect x="3" y="3" width="10" height="10" stroke-dasharray="2.5 2"/>',
      },
      {
        id: "eyedropper",
        label: "Color Picker",
        shortLabel: "Picker",
        shortcut: "I",
        svgPath: '<path d="M10 3l3 3-7 7H3v-3z"/><path d="M8 5l3 3"/>',
      },
      {
        id: "move",
        label: "Move Layer",
        shortLabel: "Move",
        shortcut: "V",
        svgPath:
          '<path d="M8 2v12M2 8h12M6 4l2-2 2 2M6 12l2 2 2-2M4 6l-2 2 2 2M12 6l2 2-2 2"/>',
      },
      {
        id: "hand",
        label: "Pan Canvas",
        shortLabel: "Pan",
        shortcut: "H",
        svgPath:
          '<path d="M5 8V4.5a1 1 0 0 1 2 0V8m0-3.5a1 1 0 0 1 2 0V8m0-3a1 1 0 0 1 2 0v3.5m0-1.5a1 1 0 0 1 2 0V11a4 4 0 0 1-4 4H7a4 4 0 0 1-3.5-2L2 10a1 1 0 0 1 1.5-1L5 10"/>',
      },
    ];
  }

  return [
    {
      id: "select",
      label: "Select & Transform",
      shortLabel: "Select",
      shortcut: "V",
      svgPath: '<path d="M3 2l4 12 2-4 4-2z"/>',
    },
    {
      id: "node",
      label: "Node / Path Edit",
      shortLabel: "Node",
      shortcut: "A",
      svgPath:
        '<circle cx="4" cy="12" r="2"/><circle cx="12" cy="4" r="2"/><path d="M5.5 10.5Q6 6 10.5 5.5"/>',
    },
    {
      id: "pen",
      label: "Bezier Pen",
      shortLabel: "Pen",
      shortcut: "P",
      svgPath:
        '<path d="M9 2l5 5-4 6-7 1 1-7z"/><circle cx="8" cy="8" r="1.2"/>',
    },
    {
      id: "pencil",
      label: "Freehand Pencil",
      shortLabel: "Pencil",
      shortcut: "B",
      svgPath: '<path d="M2 12c2-5 4-5 6 0s4 5 6 0"/>',
    },
    {
      id: "rect",
      label: "Rectangle",
      shortLabel: "Rect",
      shortcut: "R",
      svgPath: '<rect x="3" y="4" width="10" height="8" rx="1"/>',
    },
    {
      id: "ellipse",
      label: "Ellipse",
      shortLabel: "Ellipse",
      shortcut: "E",
      svgPath: '<ellipse cx="8" cy="8" rx="5.5" ry="4"/>',
    },
    {
      id: "polygon",
      label: "Polygon",
      shortLabel: "Polygon",
      shortcut: "Y",
      svgPath: '<polygon points="8,2 13,5.5 11,13 5,13 3,5.5"/>',
    },
    {
      id: "star",
      label: "Star",
      shortLabel: "Star",
      shortcut: "S",
      svgPath:
        '<polygon points="8,2 9.8,5.8 14,6.3 10.9,9.2 11.7,13.5 8,11.4 4.3,13.5 5.1,9.2 2,6.3 6.2,5.8"/>',
    },
    {
      id: "line",
      label: "Line Segment",
      shortLabel: "Line",
      shortcut: "L",
      svgPath: '<line x1="3" y1="13" x2="13" y2="3"/>',
    },
    {
      id: "text",
      label: "Text",
      shortLabel: "Text",
      shortcut: "T",
      svgPath: '<path d="M3 4h10M8 4v9M6 13h4"/>',
    },
    {
      id: "eyedropper",
      label: "Eyedropper",
      shortLabel: "Picker",
      shortcut: "I",
      svgPath: '<path d="M10 3l3 3-7 7H3v-3z"/><path d="M8 5l3 3"/>',
    },
    {
      id: "hand",
      label: "Pan Canvas",
      shortLabel: "Pan",
      shortcut: "H",
      svgPath:
        '<path d="M5 8V4.5a1 1 0 0 1 2 0V8m0-3.5a1 1 0 0 1 2 0V8m0-3a1 1 0 0 1 2 0v3.5m0-1.5a1 1 0 0 1 2 0V11a4 4 0 0 1-4 4H7a4 4 0 0 1-3.5-2L2 10a1 1 0 0 1 1.5-1L5 10"/>',
    },
    {
      id: "zoom",
      label: "Zoom",
      shortLabel: "Zoom",
      shortcut: "Z",
      svgPath:
        '<circle cx="7" cy="7" r="4"/><line x1="10" y1="10" x2="14" y2="14"/>',
    },
  ];
}
