/**
 * .agents/scripts/shadow-claw-draw-encoders/create-module-worker-blob-url.js
 */

/**
 * Creates a same-origin `blob:` ES module shim importing a cross-origin worker script.
 * @param {string} workerModuleUrl
 * @returns {string}
 */
export function createModuleWorkerBlobUrl(workerModuleUrl) {
  const source = `import ${JSON.stringify(workerModuleUrl)};\n`;
  return URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
}
