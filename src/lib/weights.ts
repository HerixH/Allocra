/** Largest-remainder allocation in basis points. Caps sum to 10_000. */
export function largestRemainder(weights: number[]): number[] {
  if (weights.length === 0) return [];
  const total = weights.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return equalWeights(weights.length);

  const exact = weights.map((value) => (value / total) * 10_000);
  const floors = exact.map((value) => Math.floor(value));
  let remainder = 10_000 - floors.reduce((sum, value) => sum + value, 0);
  const order = exact
    .map((value, index) => ({ index, fraction: value - floors[index] }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);

  const result = [...floors];
  for (const item of order) {
    if (remainder <= 0) break;
    result[item.index] += 1;
    remainder -= 1;
  }
  return result;
}

export function equalWeights(count: number): number[] {
  if (count <= 0) return [];
  return largestRemainder(Array.from({ length: count }, () => 1));
}

/**
 * Cap any single weight, then redistribute leftover basis points
 * across names that still have room. Names are already ranked.
 */
export function capWeights(raw: number[], maxBps: number): number[] {
  if (raw.length === 0) return [];
  const max = Math.max(1, Math.min(10_000, Math.round(maxBps)));
  if (raw.length * max < 10_000) return raw;

  const weights = raw.map((value) => Math.min(value, max));
  let leftover = 10_000 - weights.reduce((sum, value) => sum + value, 0);
  if (leftover === 0) return weights;

  let guard = 0;
  while (leftover > 0 && guard < 10_000) {
    guard += 1;
    const open = weights
      .map((value, index) => ({ index, room: max - value }))
      .filter((item) => item.room > 0);
    if (open.length === 0) break;
    const share = Math.max(1, Math.floor(leftover / open.length));
    let distributed = 0;
    for (const item of open) {
      const add = Math.min(item.room, share, leftover - distributed);
      if (add <= 0) continue;
      weights[item.index] += add;
      distributed += add;
    }
    if (distributed === 0) break;
    leftover -= distributed;
  }
  return weights;
}
