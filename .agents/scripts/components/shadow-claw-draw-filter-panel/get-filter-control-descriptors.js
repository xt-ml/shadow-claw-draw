/**
 * .agents/scripts/components/shadow-claw-draw-filter-panel/get-filter-control-descriptors.js
 */

/** @import { BitmapFilters } from "../../types.js" */
/** @import { FilterControlDescriptor } from "../types.js" */

import {
  DEFAULT_SHADOW_COLOR,
  FILTER_KEYS,
} from "../../shadow-claw-draw-filters/constants.js";
import { createDefaultFilters } from "../../shadow-claw-draw-filters/create-default-filters.js";
import { getFilterLabel } from "../../shadow-claw-draw-filters/get-filter-label.js";
import { formatFilterValue } from "../../shadow-claw-draw-filters/format-filter-value.js";

/**
 * Builds normalized slider/color descriptors for all bitmap CSS filter controls.
 * @param {BitmapFilters | null | undefined} [filters]
 * @param {string} [shadowColor]
 * @returns {FilterControlDescriptor[]}
 */
export function getFilterControlDescriptors(
  filters,
  shadowColor = DEFAULT_SHADOW_COLOR,
) {
  const f = filters || createDefaultFilters();
  return FILTER_KEYS.map((key) => {
    if (key === "shadow") {
      return {
        key: "shadow",
        label: getFilterLabel("shadow"),
        isShadowGroup: true,
        shadowColor,
        subControls: [
          {
            key: "shadowX",
            subLabel: "X",
            ...f.shadowX,
            formatted: formatFilterValue("shadowX", f.shadowX),
          },
          {
            key: "shadowY",
            subLabel: "Y",
            ...f.shadowY,
            formatted: formatFilterValue("shadowY", f.shadowY),
          },
          {
            key: "shadowBlur",
            subLabel: "Blur",
            ...f.shadowBlur,
            formatted: formatFilterValue("shadowBlur", f.shadowBlur),
          },
        ],
      };
    }
    const ctrl = f[key];
    return {
      key,
      label: getFilterLabel(key),
      isShadowGroup: false,
      ...ctrl,
      formatted: formatFilterValue(key, ctrl),
    };
  });
}
