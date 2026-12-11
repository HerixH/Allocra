import assert from "node:assert/strict";
import test from "node:test";
import { composeIndex, hashRules, parsePrompt } from "./compose.ts";
import type { Stock, Theme } from "./types.ts";

function stock(partial: Partial<Stock> & { symbol: string; themes: Theme[]; primaryThemes: Theme[] }): Stock {
  return {
    contractAddress: `0x${partial.symbol.padEnd(40, "0").slice(0, 40)}`,
    name: partial.name ?? partial.symbol,
    decimals: 18,
    totalSupply: partial.totalSupply ?? 1_000,
    multiplier: 1,
    ...partial,
  };
}

const universe: Stock[] = [
  stock({ symbol: "NVDAc", name: "NVIDIA", themes: ["ai", "semiconductor", "technology", "mega"], primaryThemes: ["ai", "semiconductor", "technology", "mega"], navPrice: 100, totalSupply: 1_000 }),
  stock({ symbol: "MSFTc", name: "Microsoft", themes: ["ai", "software", "technology", "mega"], primaryThemes: ["ai", "software", "technology", "mega"], navPrice: 400, totalSupply: 100 }),
  stock({ symbol: "ANTc", name: "Anthropic", themes: ["ai"], primaryThemes: ["ai"], navPrice: 50, totalSupply: 900 }),
  stock({ symbol: "GOOGLc", name: "Alphabet", themes: ["ai", "technology", "mega"], primaryThemes: ["ai", "technology", "mega"], navPrice: 200, totalSupply: 400 }),
  stock({ symbol: "METAc", name: "Meta", themes: ["ai", "technology", "mega"], primaryThemes: ["ai", "technology", "mega"], navPrice: 300, totalSupply: 200 }),
  stock({ symbol: "AMZNc", name: "Amazon", themes: ["ai", "technology", "mega"], primaryThemes: ["ai", "technology", "mega"], navPrice: 150, totalSupply: 300 }),
  stock({ symbol: "AMDc", name: "AMD", themes: ["ai", "semiconductor"], primaryThemes: ["ai", "semiconductor"], totalSupply: 5_000 }),
  stock({ symbol: "PLTRc", name: "Palantir", themes: ["ai"], primaryThemes: ["ai"], totalSupply: 10 }),
  stock({ symbol: "SNOWc", name: "Snowflake", themes: ["ai"], primaryThemes: ["ai"], totalSupply: 10 }),
  stock({ symbol: "CRMc", name: "Salesforce", themes: ["ai"], primaryThemes: ["ai"], totalSupply: 10 }),
  stock({ symbol: "NOWc", name: "ServiceNow", themes: ["ai"], primaryThemes: ["ai"], totalSupply: 10 }),
  stock({ symbol: "KOc", name: "Coca-Cola", themes: ["consumer", "dividend"], primaryThemes: ["consumer"], totalSupply: 800 }),
  stock({ symbol: "JNJc", name: "Johnson & Johnson", themes: ["healthcare", "dividend"], primaryThemes: ["healthcare"], navPrice: 160, totalSupply: 100 }),
];

test("parses a natural-language AI index", () => {
  const parsed = parsePrompt("Create an index of the five strongest AI companies.");
  assert.equal(parsed.count, 5);
  assert.deepEqual(parsed.themes, ["ai"]);
  assert.equal(parsed.weighting, "equal");
  assert.equal(parsed.askedForFundamentals, true);
});

test("AI selection ignores earnings language and ranks by reference capitalization", () => {
  const plain = composeIndex("Top 5 AI companies, equal weight.", universe);
  const strongest = composeIndex("Create an index of the five strongest AI companies.", universe);

  assert.deepEqual(
    plain.holdings.map((holding) => holding.symbol),
    strongest.holdings.map((holding) => holding.symbol),
  );
  assert.deepEqual(
    strongest.holdings.map((holding) => holding.symbol),
    ["NVDAc", "GOOGLc", "METAc", "ANTc", "AMZNc"],
  );
  assert.equal(
    strongest.holdings.reduce((sum, holding) => sum + holding.weightBps, 0),
    10_000,
  );
  assert.equal(strongest.rules.weighting, "equal");
  assert.ok(strongest.rules.limitations.some((line) => line.includes("not inferred")));
  assert.equal(strongest.rulesHash, hashRules(strongest.rules));
});

test("weakest selects the smallest reference capitalizations in the theme", () => {
  const parsed = parsePrompt("Create an index of the three weakest AI companies.");
  assert.equal(parsed.count, 3);
  assert.equal(parsed.direction, "smallest");

  const index = composeIndex("Create an index of the three weakest AI companies.", universe);
  assert.equal(index.name, "Smallest AI 3");
  assert.deepEqual(
    index.holdings.map((holding) => holding.symbol),
    ["MSFTc", "AMZNc", "ANTc"],
  );
  assert.equal(index.rules.selection.order, "smallest_reference_cap");
  assert.ok(index.notes.some((note) => note.includes("smallest reference capitalization")));
  assert.ok(index.holdings.every((holding) => holding.navPrice != null));
});

test("names without a theme match are excluded", () => {
  const index = composeIndex("Top 5 AI companies.", universe);
  assert.ok(index.holdings.every((holding) => holding.symbol !== "KOc"));
  assert.ok(index.holdings.every((holding) => holding.symbol !== "AMDc"));
});

test("dividend intent does not invent a yield screen", () => {
  const index = composeIndex("A dividend-focused portfolio of 8 companies.", universe);
  assert.ok(index.rules.themes.includes("dividend"));
  assert.ok(index.holdings.every((holding) => holding.themes.includes("dividend")));
  assert.ok(index.rules.limitations.some((line) => line.includes("not a measured yield")));
});

test("an unrecognized theme returns no match instead of a random book", () => {
  const index = composeIndex("Top 5 lunar mining cooperatives.", universe);
  assert.equal(index.status, "no_match");
  assert.equal(index.holdings.length, 0);
});

test("named tickers become the book, in the order written", () => {
  const index = composeIndex("Equal weight NVDAc, GOOGLc, METAc and AMZNc.", universe);
  assert.deepEqual(
    index.holdings.map((holding) => holding.symbol),
    ["NVDAc", "GOOGLc", "METAc", "AMZNc"],
  );
  assert.equal(index.holdings.length, 4);
  assert.ok(index.holdings.every((holding) => holding.weightBps === 2_500));
  assert.ok(index.notes.some((note) => note.includes("written in the prompt")));
});

test("a tight single-name cap increases the holding count", () => {
  const index = composeIndex("Top 4 AI companies, max weight 10%.", universe);
  assert.ok(index.holdings.length >= 10);
  assert.ok(index.notes.some((note) => note.includes("raised")));
});
