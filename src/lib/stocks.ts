import { themesFor } from "./themes";
import type { Stock, UniverseSnapshot } from "./types";
import { upstreamFetch } from "./upstream";

const ENDPOINT = "https://api.coinbase.com/v1/tokenized-stocks";
const CACHE_MS = 60_000;

type ApiToken = {
  contract_address?: string;
  symbol?: string;
  name?: string;
  decimals?: number;
  icon_url?: string;
  total_supply?: number;
  isin?: string;
  multiplier?: number;
  description?: string;
  nav_price?: number;
  nav_price_updated_at?: string;
};

type ApiPage = {
  tokens?: ApiToken[];
  next_page_token?: string;
};

let cache: { at: number; snapshot: UniverseSnapshot } | null = null;
let pending: Promise<UniverseSnapshot> | null = null;

function normalize(token: ApiToken): Stock | null {
  if (!token.contract_address || !token.symbol || !token.name) return null;
  const tagged = themesFor(token.symbol, token.name);
  return {
    contractAddress: token.contract_address,
    symbol: token.symbol,
    name: token.name,
    decimals: token.decimals ?? 18,
    iconUrl: token.icon_url,
    totalSupply: token.total_supply,
    isin: token.isin,
    multiplier: token.multiplier,
    description: token.description,
    navPrice: typeof token.nav_price === "number" && token.nav_price > 0 ? token.nav_price : undefined,
    navPriceUpdatedAt: token.nav_price_updated_at,
    themes: tagged.themes,
    primaryThemes: tagged.primaryThemes,
  };
}

export function getUniverse(): Promise<UniverseSnapshot> {
  if (cache && Date.now() - cache.at < CACHE_MS) return Promise.resolve(cache.snapshot);
  if (!pending) {
    pending = loadUniverse()
      .then((snapshot) => {
        cache = { at: Date.now(), snapshot };
        return snapshot;
      })
      .catch((error: unknown) => {
        if (cache) return cache.snapshot;
        throw error;
      })
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

async function loadUniverse(): Promise<UniverseSnapshot> {
  const stocks: Stock[] = [];
  let pageToken: string | undefined;

  for (let page = 0; page < 12; page += 1) {
    const url = new URL(ENDPOINT);
    url.searchParams.set("page_size", "500");
    url.searchParams.set("include_zero_supply", "false");
    if (pageToken) url.searchParams.set("page_token", pageToken);

    const response = await upstreamFetch(url);
    if (!response.ok) {
      throw new Error(`Tokenized Stocks API returned ${response.status}`);
    }

    const body = (await response.json()) as ApiPage;
    for (const token of body.tokens ?? []) {
      const stock = normalize(token);
      if (stock && (stock.totalSupply ?? 0) > 0) stocks.push(stock);
    }

    if (!body.next_page_token) break;
    pageToken = body.next_page_token;
  }

  if (stocks.length === 0) throw new Error("The tokenized stock list came back empty.");
  stocks.sort((a, b) => a.symbol.localeCompare(b.symbol));
  return { fetchedAt: new Date().toISOString(), stocks };
}

/** Total-return token price × raw token supply. The NAV already includes the multiplier. */
export function referenceCapitalization(stock: Pick<Stock, "navPrice" | "totalSupply">): number {
  if (stock.navPrice == null || stock.navPrice <= 0 || stock.totalSupply == null) return 0;
  return stock.navPrice * stock.totalSupply;
}
