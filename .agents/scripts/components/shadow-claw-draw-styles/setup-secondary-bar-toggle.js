/**
 * .agents/scripts/components/shadow-claw-draw-styles/setup-secondary-bar-toggle.js
 *
 * Shared controller for collapsible workbench secondary toolbars (`More ▾`).
 * Automatically hides the toggle button whenever the secondary bar is missing
 * or contains no visible interactive controls.
 */

/**
 * @typedef {object} SetupSecondaryBarToggleOptions
 * @property {HTMLElement | null | undefined} moreBtn
 * @property {HTMLElement | null | undefined} secondaryBar
 * @property {string} openClass
 * @property {(open: boolean) => void} [onToggle]
 */

/**
 * @typedef {object} SecondaryBarToggleController
 * @property {() => boolean} sync
 * @property {() => boolean} isOpen
 * @property {(next: boolean) => boolean} setOpen
 */

const SECONDARY_BAR_CONTROL_SELECTOR =
  "button, input, select, textarea, a[href], [role='button'], [role='switch'], [tabindex]";

/**
 * Checks whether an element or any ancestor before `boundary` is marked hidden.
 * @param {HTMLElement} el
 * @param {HTMLElement} boundary
 * @returns {boolean}
 */
function isElementOrAncestorHidden(el, boundary) {
  /** @type {HTMLElement | null} */
  let cur = el;
  while (cur && cur !== boundary) {
    if (
      cur.hidden ||
      cur.hasAttribute("hidden") ||
      cur.classList?.contains("hidden")
    ) {
      return true;
    }
    cur = cur.parentElement;
  }
  return false;
}

/**
 * Returns `true` when `secondaryBar` contains at least one visible control.
 * @param {HTMLElement | null | undefined} secondaryBar
 * @returns {boolean}
 */
export function hasSecondaryBarContent(secondaryBar) {
  if (!secondaryBar) return false;
  const controls = secondaryBar.querySelectorAll(
    SECONDARY_BAR_CONTROL_SELECTOR,
  );
  for (const node of controls) {
    const el = /** @type {HTMLElement} */ (node);
    if (isElementOrAncestorHidden(el, secondaryBar)) continue;
    if (el.localName === "input") {
      const inputType = (el.getAttribute("type") || "").toLowerCase();
      if (inputType === "hidden" || inputType === "file") continue;
    }
    return true;
  }
  return false;
}

/**
 * Wires a workbench `More ▾` button to its secondary toolbar and hides the
 * toggle whenever there are no visible secondary controls to display.
 * @param {SetupSecondaryBarToggleOptions} options
 * @returns {SecondaryBarToggleController}
 */
export function setupSecondaryBarToggle({
  moreBtn,
  secondaryBar,
  openClass,
  onToggle,
}) {
  let open = false;

  /** @returns {boolean} */
  const sync = () => {
    const hasContent = hasSecondaryBarContent(secondaryBar);
    if (!hasContent) {
      open = false;
      if (moreBtn) {
        moreBtn.hidden = true;
        moreBtn.setAttribute("aria-expanded", "false");
      }
      secondaryBar?.classList.remove(openClass);
      onToggle?.(false);
      return false;
    }

    if (moreBtn) {
      moreBtn.hidden = false;
      moreBtn.setAttribute("aria-expanded", String(open));
    }
    secondaryBar?.classList.toggle(openClass, open);
    return true;
  };

  /**
   * @param {boolean} next
   * @returns {boolean}
   */
  const setOpen = (next) => {
    if (!hasSecondaryBarContent(secondaryBar)) {
      sync();
      return false;
    }
    open = Boolean(next);
    if (moreBtn) {
      moreBtn.hidden = false;
      moreBtn.setAttribute("aria-expanded", String(open));
    }
    secondaryBar?.classList.toggle(openClass, open);
    onToggle?.(open);
    return open;
  };

  moreBtn?.addEventListener("click", () => {
    if (!hasSecondaryBarContent(secondaryBar)) {
      sync();
      return;
    }
    setOpen(!open);
  });

  sync();

  return {
    sync,
    isOpen: () => open,
    setOpen,
  };
}
