import test from "node:test";
import assert from "node:assert/strict";
import { clamp } from "./clamp.js";
import { deepClone } from "./deep-clone.js";
import { roundNum } from "./round-num.js";

test("Schema: clamp, roundNum, and deepClone handle NaN and nested values", () => {
  assert.equal(clamp(NaN, 0, 10), 0);
  assert.equal(roundNum(NaN), 0);
  assert.deepEqual(deepClone({ a: 1, b: [2] }), { a: 1, b: [2] });
});
