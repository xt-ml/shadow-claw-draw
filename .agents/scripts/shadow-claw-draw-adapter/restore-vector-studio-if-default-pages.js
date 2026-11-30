/**
 * .agents/scripts/shadow-claw-draw-adapter/restore-vector-studio-if-default-pages.js
 */

/**
 * Replaces a default ShadowClaw Pages landing container with `<shadow-claw-draw-vector-workbench>`
 * when no Draw workbench element is present yet.
 * @param {Element | null | undefined} container
 * @returns {boolean}
 */
export function restoreVectorStudioIfDefaultPages(container) {
  if (
    !container ||
    typeof document === "undefined" ||
    typeof container.querySelector !== "function" ||
    typeof container.replaceChildren !== "function"
  ) {
    return false;
  }
  const hasWorkbench = container.querySelector(
    "shadow-claw-draw-vector-workbench, shadow-claw-draw-bitmap-workbench, shadow-claw-draw-animation-workbench",
  );
  if (hasWorkbench) return false;

  const heading = container.querySelector("article h2");
  const isDefaultPages =
    heading?.textContent?.trim() === "Welcome to ShadowClaw Pages" ||
    (container.textContent?.includes("Welcome to ShadowClaw Pages") &&
      container.textContent?.includes(
        "default static page for your workspace",
      ));
  if (!isDefaultPages) return false;

  const pageDiv = document.createElement("div");
  pageDiv.className = "scdraw-workbench-page";
  pageDiv.setAttribute("data-no-swipe", "true");
  pageDiv.setAttribute("data-no-nav", "true");

  const wb = document.createElement("shadow-claw-draw-vector-workbench");
  wb.setAttribute("data-no-swipe", "true");
  wb.setAttribute("data-no-nav", "true");
  pageDiv.appendChild(wb);
  container.replaceChildren(pageDiv);

  // Do NOT call pagesHost.pageFrontmatter.set() here — writing to that signal
  // triggers shadow-claw-pages to call renderSelectedPage() again, which calls
  // init(container) again, creating an infinite loop.
  if (typeof document.title === "string") {
    document.title = "ShadowClaw Draw — Vector Studio";
  }
  return true;
}
