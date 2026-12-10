import assert from "node:assert/strict";
import test from "node:test";
import { metricsFor } from "./metrics.ts";
import type { Holding } from "./types.ts";

function holding(weightBps: number, nav?: number, updatedAt?: string): Holding {
  return {
    symbol: `S${weightBps}`,
    name: "Sample",
    contractAddress: "0x0000000000000000000000000000000000000001",
    weightBps,
    score: 1,
    reasons: [],
    navPrice: nav,
    navPriceUpdatedAt: updatedAt,
    themes: [],
  };
}

test("metrics mark an index only when every holding has a reference value", () => {
  const open = metricsFor([holding(5000, 10), holding(5000)]);
  assert.equal(open.marked, false);
  assert.equal(open.navCovered, 1);

  const closed = metricsFor([holding(5000, 10), holding(5000, 20)]);
  assert.equal(closed.marked, true);
  assert.equal(closed.effectiveNames, 2);
  assert.equal(closed.hhi, 0.5);
});

test("a day-old reference value is not treated as stale", () => {
  const recent = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const stats = metricsFor([holding(10_000, 10, recent)]);
  assert.equal(stats.staleNavs, 0);
});
