import type { Holding } from "./types";

export type IndexMetrics = {
  holdings: number;
  navCoverage: number;
  navCovered: number;
  hhi: number;
  effectiveNames: number;
  maxWeightBps: number;
  staleNavs: number;
  marked: boolean;
};

const STALE_MS = 1000 * 60 * 60 * 36;

export function metricsFor(holdings: Holding[], now = Date.now()): IndexMetrics {
  const weights = holdings.map((holding) => holding.weightBps / 10_000);
  const hhi = weights.reduce((sum, weight) => sum + weight * weight, 0);
  const navCovered = holdings.filter((holding) => holding.navPrice != null).length;
  const staleNavs = holdings.filter((holding) => {
    if (!holding.navPriceUpdatedAt) return false;
    return now - Date.parse(holding.navPriceUpdatedAt) > STALE_MS;
  }).length;

  return {
    holdings: holdings.length,
    navCoverage: holdings.length === 0 ? 0 : navCovered / holdings.length,
    navCovered,
    hhi,
    effectiveNames: hhi > 0 ? 1 / hhi : 0,
    maxWeightBps: holdings.reduce((max, holding) => Math.max(max, holding.weightBps), 0),
    staleNavs,
    marked: holdings.length > 0 && navCovered === holdings.length,
  };
}
