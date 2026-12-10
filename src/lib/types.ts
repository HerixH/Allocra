export type Theme =
  | "ai"
  | "semiconductor"
  | "software"
  | "technology"
  | "energy"
  | "healthcare"
  | "financial"
  | "consumer"
  | "ev"
  | "mega"
  | "quantum"
  | "crypto"
  | "space"
  | "dividend"
  | "industrial";

export type WeightingMethod = "equal" | "reference_capitalization";

export type Stock = {
  contractAddress: string;
  symbol: string;
  name: string;
  decimals: number;
  iconUrl?: string;
  totalSupply?: number;
  isin?: string;
  multiplier?: number;
  description?: string;
  navPrice?: number;
  navPriceUpdatedAt?: string;
  themes: Theme[];
  primaryThemes: Theme[];
};

export type IndexRules = {
  methodology: "allocra-methodology-v1";
  universe: "base-tokenized-stocks";
  prompt: string;
  themes: Theme[];
  themeMatch: "all" | "any" | "universe";
  selection: {
    method: "ranked_qualification";
    count: number;
    /** Present only when the prompt asks for the smallest names. Omitted otherwise so existing rules hashes stay stable. */
    order?: "smallest_reference_cap";
  };
  ranking: string;
  weighting: WeightingMethod;
  maxSingleNameBps: number;
  rebalance: {
    trigger: "drift";
    driftBps: number;
    execution: "wallet_approved_non_custodial";
  };
  limitations: string[];
};

export type Holding = {
  symbol: string;
  name: string;
  contractAddress: string;
  iconUrl?: string;
  weightBps: number;
  score: number;
  reasons: string[];
  navPrice?: number;
  navPriceUpdatedAt?: string;
  totalSupply?: number;
  multiplier?: number;
  referenceCap?: number;
  themes: Theme[];
};

export type ComposedIndex = {
  id?: string;
  name: string;
  creator: string;
  createdAt: string;
  prompt: string;
  summary: string;
  rules: IndexRules;
  rulesHash: string;
  holdings: Holding[];
  notes: string[];
  status: "ready" | "no_match";
};

export type UniverseSnapshot = {
  fetchedAt: string;
  stocks: Stock[];
};

export type StoredIndex = ComposedIndex & {
  id: string;
  origin: "local" | "protocol";
};
