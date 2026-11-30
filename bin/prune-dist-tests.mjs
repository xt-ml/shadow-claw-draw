#!/usr/bin/env node
/**
 * bin/prune-dist-tests.mjs
 *
 * Removes colocated test files (`*.test.mjs` and their `.br` / `.gz` compressed copies)
 * copied into `dist/public/` during production builds.
 */

import { existsSync, readdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const TEST_ARTIFACT_RE = /\.test\.mjs(?:\.(?:br|gz))?$/;

/**
 * Recursively removes `.test.mjs`, `.test.mjs.br`, and `.test.mjs.gz` files from `distDir`.
 * @param {string} [distDir]
 * @returns {{ removed: string[] }}
 */
export function pruneDistTests(distDir = resolve(ROOT, "dist/public")) {
  /** @type {string[]} */
  const removed = [];
  if (!existsSync(distDir)) {
    return { removed };
  }

  /** @param {string} dir */
  const walk = (dir) => {
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && TEST_ARTIFACT_RE.test(entry.name)) {
        rmSync(fullPath, { force: true });
        removed.push(fullPath);
      }
    }
  };

  walk(distDir);
  return { removed };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { removed } = pruneDistTests();
  if (removed.length > 0) {
    console.log(`Pruned ${removed.length} test artifact(s) from dist/public`);
  }
}
