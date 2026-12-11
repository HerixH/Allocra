import { createHash } from "crypto";
import { referenceCapitalization } from "./stocks";
import { THEME_LABEL } from "./themes";
import type { ComposedIndex, Holding, IndexRules, Stock, Theme, WeightingMethod } from "./types";
import { capWeights, equalWeights, largestRemainder } from "./weights";

const BASE_LIMITATIONS = [
  "Earnings, revenue growth, analyst ratings, and dividend yields are not published by the Base Tokenized Stocks API and are not inferred.",
  "A Chainlink NAV is a total-return reference value, not a live bid, ask, or execution price. Feeds can go stale outside market hours.",
  "Theme tags are an Allocra curator map of each issuer's business. They are not an official sector classification.",
  "Reference capitalization is the Chainlink total-return NAV times raw token supply. That NAV already includes the multiplier, so it is not multiplied again. It is not the issuer's exchange market capitalization.",
  "Allocra does not custody assets, pool capital, or submit trades. Matching a target requires a wallet the holder controls.",
];

const THEME_PATTERNS: { theme: Theme; pattern: RegExp }[] = [
  { theme: "quantum", pattern: /\bquantum\b/i },
  { theme: "semiconductor", pattern: /semiconductor|\bchips?\b|chipmaker/i },
  { theme: "dividend", pattern: /dividend|\byield\b|income portfolio/i },
  { theme: "healthcare", pattern: /health|pharma|biotech|drug/i },
  { theme: "energy", pattern: /renewable|clean energy|\bsolar\b|\benergy\b|\bnuclear\b|\bpower\b/i },
  { theme: "financial", pattern: /\bbanks?\b|fintech|financial|payment/i },
  { theme: "consumer", pattern: /consumer|\bretail\b|restaurant/i },
  { theme: "ev", pattern: /\bev\b|electric vehicle|automotive|\bautos?\b/i },
  { theme: "mega", pattern: /mega[- ]?cap|big tech|magnificent/i },
  { theme: "crypto", pattern: /crypto|bitcoin|digital asset/i },
  { theme: "space", pattern: /\bspace\b|aerospace/i },
  { theme: "software", pattern: /software|\bsaas\b|\bcloud\b/i },
  { theme: "ai", pattern: /\bai\b|artificial intelligence|machine learning|\bllm\b/i },
  { theme: "technology", pattern: /technolog/i },
  { theme: "industrial", pattern: /industrial/i },
];

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  twelve: 12,
};

export type ComposeOverrides = {
  themes?: Theme[];
  count?: number;
  weighting?: WeightingMethod;
  maxSingleNameBps?: number;
  driftBps?: number;
  creator?: string;
  id?: string;
  name?: string;
};

export function parsePrompt(prompt: string): {
  themes: Theme[];
  count: number;
  weighting: WeightingMethod;
  maxSingleNameBps?: number;
  driftBps: number;
  direction: RankDirection;
  askedForFundamentals: boolean;
} {
  const count = readCount(prompt);
  const themes = THEME_PATTERNS.filter((item) => item.pattern.test(prompt)).map((item) => item.theme);
  const weighting: WeightingMethod = /market cap|cap[- ]weight|reference[- ]value weight|nav[- ]weight/i.test(prompt)
    ? "reference_capitalization"
    : "equal";
  const direction: RankDirection = /\b(weakest|smallest|lowest)\b/i.test(prompt) ? "smallest" : "largest";

  const maxMatch = prompt.match(/max(?:imum)?(?: single[- ]name| weight)?\s+(\d{1,2})\s*%/i);
  const driftMatch = prompt.match(/(?:drift|rebalance)(?:\s+\w+){0,4}?\s+(\d{1,2})\s*%/i);

  return {
    themes,
    count,
    weighting,
    direction,
    maxSingleNameBps: maxMatch ? clamp(Number(maxMatch[1]) * 100, 100, 10_000) : undefined,
    driftBps: driftMatch ? clamp(Number(driftMatch[1]) * 100, 50, 2_000) : 500,
    askedForFundamentals: /earning|revenue|profit|dividend|yield|growth|strongest|weakest|smallest|lowest|momentum/i.test(prompt),
  };
}

type RankDirection = "largest" | "smallest";

function readCount(prompt: string): number {
  const top = prompt.match(/\btop\s+(\d{1,2})\b/i);
  if (top) return clamp(Number(top[1]), 1, 15);
  const word = prompt.match(
    /\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve)\b/i,
  );
  if (word) return NUMBER_WORDS[word[1].toLowerCase()];
  const digit = prompt.match(/\b(\d{1,2})\b/);
  if (digit) return clamp(Number(digit[1]), 1, 15);
  return 8;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

type Ranked = {
  stock: Stock;
  score: number;
  reasons: string[];
};

export function composeIndex(prompt: string, stocks: Stock[], overrides: ComposeOverrides = {}): ComposedIndex {
  const parsed = parsePrompt(prompt);
  const named = stocksNamedIn(prompt, stocks);
  const pinned = named.length >= 2;
  let themes = overrides.themes ?? parsed.themes;
  const universeRequested =
    overrides.themes !== undefined
      ? overrides.themes.length === 0
      : /entire universe|all tokenized stocks|whole universe/i.test(prompt);
  if (!pinned && themes.length === 0 && !universeRequested) {
    return emptyIndex(prompt, themes, overrides.creator ?? "You");
  }
  if (pinned && themes.length === 0) {
    themes = [...new Set(named.flatMap((stock) => stock.primaryThemes))];
  }
  const weighting = overrides.weighting ?? parsed.weighting;
  let count = pinned ? named.length : overrides.count ?? parsed.count;
  const driftBps = overrides.driftBps ?? parsed.driftBps;
  const notes: string[] = [];
  if (pinned) {
    notes.push("These names were written in the prompt, so theme rank was not used.");
  }

  const minNamesForCap = overrides.maxSingleNameBps
    ? Math.ceil(10_000 / overrides.maxSingleNameBps)
    : parsed.maxSingleNameBps
      ? Math.ceil(10_000 / parsed.maxSingleNameBps)
      : count;
  const requestedMax = overrides.maxSingleNameBps ?? parsed.maxSingleNameBps;
  if (!pinned && requestedMax && count < minNamesForCap) {
    notes.push(
      `The requested count was raised from ${count} to ${minNamesForCap} so no holding needs more than ${formatBps(requestedMax)} under the single-name cap.`,
    );
    count = Math.min(15, minNamesForCap);
  }

  const direction = parsed.direction;
  const ranked = pinned
    ? named.map((stock) => ({ stock, score: 0, reasons: ["Named in the prompt."] }))
    : rank(stocks, themes, direction);
  if (direction === "smallest") {
    notes.push(
      "Weakest means the smallest reference capitalization in this theme: total-return NAV times raw token supply. It is not an earnings, loss, or price-decline screen. Names without a published NAV stay behind names that have one.",
    );
  }
  if (ranked.length === 0) {
    return emptyIndex(prompt, themes, overrides.creator ?? "You");
  }

  if (themes.length > 1 && ranked.every((item) => item.reasons.some((reason) => reason.startsWith("Union match")))) {
    notes.push(
      "Too few names matched every requested theme, so qualification used the union of those themes.",
    );
  }

  const selected = ranked.slice(0, Math.min(count, ranked.length));
  if (selected.length < count) {
    notes.push(`Only ${selected.length} names qualified, short of the requested ${count}.`);
  }

  const maxSingleNameBps = requestedMax ?? Math.max(...equalWeights(selected.length));
  const weights = assignWeights(selected, weighting, maxSingleNameBps, notes);
  if (weights.some((weight) => weight > maxSingleNameBps)) {
    notes.push(
      `The ${formatBps(maxSingleNameBps)} single-name cap does not fit within ${selected.length} holdings, so targets stay at equal weight.`,
    );
  }
  const usedWeighting = notes.some((note) => note.startsWith("Reference-capitalization weighting"))
    ? "equal"
    : weighting;

  const limitations = [...BASE_LIMITATIONS];
  if (parsed.askedForFundamentals || themes.includes("dividend")) {
    limitations.unshift(
      "Words such as strongest, growth, earnings, or dividend describe intent. They do not pull a fundamental data series. Dividend tags are curator labels for issuers widely treated as dividend payers, not a measured yield.",
    );
  }

  const rules: IndexRules = {
    methodology: "allocra-methodology-v1",
    universe: "base-tokenized-stocks",
    prompt: prompt.trim(),
    themes,
    themeMatch: themeMatchFor(themes, notes),
    selection: {
      method: "ranked_qualification",
      count: selected.length,
      ...(direction === "smallest" ? { order: "smallest_reference_cap" as const } : {}),
    },
    ranking:
      direction === "smallest"
        ? "Theme fit, then the smallest reference capitalization (total-return NAV × raw token supply). Names without a NAV rank after names that have one, ordered by token supply, then ticker."
        : "Theme fit, then reference capitalization (total-return NAV × raw token supply). Names without a NAV rank after names that have one, ordered by token supply, then ticker.",
    weighting: usedWeighting,
    maxSingleNameBps,
    rebalance: {
      trigger: "drift",
      driftBps,
      execution: "wallet_approved_non_custodial",
    },
    limitations,
  };

  const holdings: Holding[] = selected.map((item, index) => ({
    symbol: item.stock.symbol,
    name: item.stock.name,
    contractAddress: item.stock.contractAddress,
    iconUrl: item.stock.iconUrl,
    weightBps: weights[index] ?? 0,
    score: item.score,
    reasons: item.reasons,
      navPrice: item.stock.navPrice,
      navPriceUpdatedAt: item.stock.navPriceUpdatedAt,
      totalSupply: item.stock.totalSupply,
      multiplier: item.stock.multiplier,
      referenceCap: referenceCapitalization(item.stock) || undefined,
      themes: item.stock.themes,
  }));

  const createdAt = new Date().toISOString();
  const name = overrides.name ?? suggestName(themes, holdings.length, direction);

  return {
    id: overrides.id,
    name,
    creator: overrides.creator ?? "You",
    createdAt,
    prompt: prompt.trim(),
    summary: summarize(rules, holdings),
    rules,
    rulesHash: hashRules(rules),
    holdings,
    notes,
    status: "ready",
  };
}

function stocksNamedIn(prompt: string, stocks: Stock[]): Stock[] {
  const hits: { stock: Stock; at: number }[] = [];
  for (const stock of stocks) {
    const pattern = new RegExp(`\\b${stock.symbol.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    const match = pattern.exec(prompt);
    if (match) hits.push({ stock, at: match.index });
  }
  hits.sort((left, right) => left.at - right.at);
  const seen = new Set<string>();
  const ordered: Stock[] = [];
  for (const hit of hits) {
    const key = hit.stock.symbol.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    ordered.push(hit.stock);
  }
  return ordered;
}

function rank(stocks: Stock[], themes: Theme[], direction: RankDirection): Ranked[] {
  const scored = stocks.map((stock) => scoreStock(stock, themes));
  const themed = themes.length === 0 ? scored : scored.filter((item) => item.score >= 30);

  if (themes.length > 1) {
    const intersection = themed.filter((item) => themes.every((theme) => item.stock.themes.includes(theme)));
    if (intersection.length >= 3) {
      return sortRanked(intersection, direction);
    }
    const union = themed.map((item) => ({
      ...item,
      reasons: [...item.reasons, "Union match: the name hits at least one requested theme"],
    }));
    return sortRanked(union, direction);
  }

  return sortRanked(themed, direction);
}

function scoreStock(stock: Stock, themes: Theme[]): Ranked {
  const reasons: string[] = [];
  let score = 0;

  if (themes.length === 0) {
    score += 10;
    reasons.push("Full tokenized-stock universe");
  }

  for (const theme of themes) {
    if (stock.primaryThemes.includes(theme)) {
      score += 50;
      reasons.push(`Primary ${THEME_LABEL[theme]} qualifier`);
    } else if (stock.themes.includes(theme)) {
      score += 30;
      reasons.push(`Secondary ${THEME_LABEL[theme]} qualifier`);
    }
  }

  if (stock.navPrice != null) {
    score += 20;
    reasons.push("Chainlink reference value is published");
  } else {
    reasons.push("No reference value published");
  }

  if ((stock.totalSupply ?? 0) > 0) score += 5;

  return { stock, score, reasons };
}

function sortRanked(items: Ranked[], direction: RankDirection): Ranked[] {
  const sign = direction === "smallest" ? 1 : -1;
  return [...items].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const cap = (referenceCapitalization(a.stock) - referenceCapitalization(b.stock)) * sign;
    if (cap !== 0) return cap;
    const supply = ((a.stock.totalSupply ?? 0) - (b.stock.totalSupply ?? 0)) * sign;
    if (supply !== 0) return supply;
    return a.stock.symbol.localeCompare(b.stock.symbol);
  });
}

function assignWeights(selected: Ranked[], weighting: WeightingMethod, maxBps: number, notes: string[]): number[] {
  if (weighting === "reference_capitalization") {
    const caps = selected.map((item) => referenceCapitalization(item.stock));
    if (caps.filter((value) => value > 0).length >= 2) {
      return capWeights(largestRemainder(caps), maxBps);
    }
    notes.push(
      "Reference-capitalization weighting needs a published NAV on at least two holdings. Equal weight was used instead.",
    );
  }
  return capWeights(equalWeights(selected.length), maxBps);
}

function themeMatchFor(themes: Theme[], notes: string[]): IndexRules["themeMatch"] {
  if (notes.some((note) => note.includes("written in the prompt"))) return themes.length === 0 ? "universe" : "any";
  if (themes.length === 0) return "universe";
  if (themes.length > 1 && notes.some((note) => note.includes("union"))) return "any";
  if (themes.length > 1) return "all";
  return "any";
}

function suggestName(themes: Theme[], count: number, direction: RankDirection): string {
  const prefix = direction === "smallest" ? "Smallest " : "";
  if (themes.length === 0) return `${prefix}Reference ${count}`;
  const label = themes.slice(0, 2).map((theme) => THEME_LABEL[theme]).join(" · ");
  return `${prefix}${label} ${count}`;
}

function summarize(rules: IndexRules, holdings: Holding[]): string {
  const themeText =
    rules.themes.length === 0
      ? "the live Base tokenized-stock universe"
      : rules.themes.map((theme) => THEME_LABEL[theme]).join(rules.themeMatch === "all" ? " and " : " or ");
  const weightText =
    rules.weighting === "equal"
      ? "equal weight"
      : "reference-capitalization weight";
  const navCount = holdings.filter((holding) => holding.navPrice != null).length;
  return `${holdings.length} names · ${themeText} · ${weightText} · ${navCount}/${holdings.length} with a NAV`;
}

export function hashRules(rules: IndexRules): string {
  return createHash("sha256").update(canonical(rules)).digest("hex");
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((item) => canonical(item)).join(",")}]`;
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical(record[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function emptyIndex(prompt: string, themes: Theme[], creator: string): ComposedIndex {
  const rules: IndexRules = {
    methodology: "allocra-methodology-v1",
    universe: "base-tokenized-stocks",
    prompt: prompt.trim(),
    themes,
    themeMatch: "any",
    selection: { method: "ranked_qualification", count: 0 },
    ranking: "No qualifying names.",
    weighting: "equal",
    maxSingleNameBps: 10_000,
    rebalance: { trigger: "drift", driftBps: 500, execution: "wallet_approved_non_custodial" },
    limitations: BASE_LIMITATIONS,
  };
  return {
    name: "No match",
    creator,
    createdAt: new Date().toISOString(),
    prompt: prompt.trim(),
    summary: "No tokenized stock on Base matched this description under the published theme map.",
    rules,
    rulesHash: hashRules(rules),
    holdings: [],
    notes: ["Try a broader theme, such as AI, semiconductors, energy, healthcare, or mega cap technology."],
    status: "no_match",
  };
}

export function formatBps(bps: number): string {
  return `${(bps / 100).toFixed(2)}%`;
}
