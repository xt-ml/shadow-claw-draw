import test from "node:test";
import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pruneDistTests } from "./prune-dist-tests.mjs";

test("pruneDistTests: removes nested .test.mjs and pre-compressed .br/.gz artifacts only", () => {
  const tmpDir = mkdtempSync(join(tmpdir(), "scdraw-prune-tests-"));
  try {
    const nestedDir = join(tmpDir, ".agents", "scripts", "components");
    mkdirSync(nestedDir, { recursive: true });

    const keepJs = join(nestedDir, "foo.js");
    const keepBr = join(nestedDir, "foo.js.br");
    const dropTest = join(nestedDir, "foo.test.mjs");
    const dropBr = join(nestedDir, "foo.test.mjs.br");
    const dropGz = join(nestedDir, "foo.test.mjs.gz");

    writeFileSync(keepJs, "export {};\n", "utf8");
    writeFileSync(keepBr, "br", "utf8");
    writeFileSync(dropTest, "// test\n", "utf8");
    writeFileSync(dropBr, "br", "utf8");
    writeFileSync(dropGz, "gz", "utf8");

    const { removed } = pruneDistTests(tmpDir);
    assert.equal(removed.length, 3);
    assert.equal(existsSync(keepJs), true);
    assert.equal(existsSync(keepBr), true);
    assert.equal(existsSync(dropTest), false);
    assert.equal(existsSync(dropBr), false);
    assert.equal(existsSync(dropGz), false);
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});
