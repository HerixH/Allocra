import assert from "node:assert/strict";
import test from "node:test";
import { capWeights, equalWeights, largestRemainder } from "./weights.ts";

test("equal weights sum to 10000", () => {
  for (const count of [1, 3, 5, 7, 8, 15]) {
    const weights = equalWeights(count);
    assert.equal(weights.reduce((sum, value) => sum + value, 0), 10_000);
    assert.ok(Math.max(...weights) - Math.min(...weights) <= 1);
  }
});

test("largest remainder preserves proportions", () => {
  const weights = largestRemainder([3, 1]);
  assert.deepEqual(weights, [7500, 2500]);
});

test("cap redistributes weight above the single-name limit", () => {
  const weights = capWeights([8000, 1000, 1000], 5000);
  assert.equal(weights.reduce((sum, value) => sum + value, 0), 10_000);
  assert.ok(weights.every((value) => value <= 5000));
});
