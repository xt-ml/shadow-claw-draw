/**
 * .agents/scripts/components/shadow-claw-draw-styles/install-page-swipe-guard.js
 */

import { installPageSwipeGuard as installSharedPageSwipeGuard } from "shadow-claw/utils/page-swipe-guard";

/**
 * Installs horizontal page-swipe touch guards on a studio workbench element.
 * @param {HTMLElement} host
 * @returns {() => void}
 */
export function installPageSwipeGuard(host) {
  return installSharedPageSwipeGuard(host, {
    extraSelectors: [".scdraw-workbench-page"],
  });
}
