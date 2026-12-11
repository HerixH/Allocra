import { upstreamFetch } from "./upstream";

const BANKR_URL = "https://api.bankr.bot/indexes/components?chain=base&kind=stocks";
const STONK_URL = "https://api.basestonk.io/api/launchpad/tokens";
const CACHE_MS = 60_000;
const MIN_WEIGHT_BPS = 100;
const MIN_NAMES = 2;
const MAX_NAMES = 20;

export type PartnerHolding = {
  symbol: string;
  contractAddress: string;
  weightBps: number;
};

export type PartnerUse = {
  bankr: {
    ok: boolean;
    fits: boolean;
    eligible: string[];
    blocked: { symbol: string; reason: string }[];
    note: string;
  };
  baseStonk: {
    ok: boolean;
    rows: { symbol: string; launches: number | null }[];
    note: string;
  };
};

type BankrComponent = {
  address?: string;
  eligible?: boolean;
  refusal?: string | null;
};

const addressPattern = /^0x[a-fA-F0-9]{40}$/;

let bankrCache: { at: number; rows: BankrComponent[] } | null = null;
const stonkCache = new Map<string, { at: number; total: number }>();

export function isContractAddress(value: string) {
  return addressPattern.test(value);
}

export async function readPartnerUse(holdings: PartnerHolding[]): Promise<PartnerUse> {
  const [bankr, baseStonk] = await Promise.all([
    bankrUse(holdings),
    stonkUse(holdings),
  ]);
  return { bankr, baseStonk };
}

async function bankrUse(holdings: PartnerHolding[]): Promise<PartnerUse["bankr"]> {
  try {
    const rows = await bankrComponents();
    const byAddress = new Map(
      rows
        .filter((row) => row.address)
        .map((row) => [row.address!.toLowerCase(), row]),
    );
    const eligible: string[] = [];
    const blocked: { symbol: string; reason: string }[] = [];
    for (const holding of holdings) {
      const row = byAddress.get(holding.contractAddress.toLowerCase());
      if (!row?.eligible) {
        blocked.push({
          symbol: holding.symbol,
          reason: row?.refusal?.trim() || "Not an eligible Bankr component.",
        });
      } else if (holding.weightBps < MIN_WEIGHT_BPS) {
        blocked.push({ symbol: holding.symbol, reason: "Weight is under 1%." });
      } else {
        eligible.push(holding.symbol);
      }
    }
    const weightSum = holdings.reduce((sum, holding) => sum + holding.weightBps, 0);
    const countFits = holdings.length >= MIN_NAMES && holdings.length <= MAX_NAMES;
    const fits = blocked.length === 0 && countFits && weightSum === 10_000;
    return {
      ok: true,
      fits,
      eligible,
      blocked,
      note: bankrNote(holdings.length, fits, blocked, countFits, weightSum),
    };
  } catch {
    return {
      ok: false,
      fits: false,
      eligible: [],
      blocked: [],
      note: "Bankr did not answer. This book was not checked.",
    };
  }
}

function bankrNote(
  count: number,
  fits: boolean,
  blocked: { symbol: string }[],
  countFits: boolean,
  weightSum: number,
) {
  if (fits) {
    return `${count} of ${count} names are eligible, and the weights already meet a Bankr basket. Allocra does not send the order.`;
  }
  if (!countFits) {
    return `A Bankr index holds ${MIN_NAMES} to ${MAX_NAMES} names. This book has ${count}. Allocra does not change the book.`;
  }
  if (weightSum !== 10_000) {
    return "The weights do not sum to 100%. Allocra does not send them to Bankr.";
  }
  const names = blocked.map((row) => row.symbol).join(", ");
  return `${names} cannot go in a Bankr basket. Allocra leaves the book unchanged and does not send an order.`;
}

async function bankrComponents(): Promise<BankrComponent[]> {
  if (bankrCache && Date.now() - bankrCache.at < CACHE_MS) return bankrCache.rows;
  try {
    const body = await readJson<{ components?: BankrComponent[] }>(BANKR_URL);
    const rows = Array.isArray(body.components) ? body.components : [];
    if (rows.length === 0) throw new Error("Bankr returned no components.");
    bankrCache = { at: Date.now(), rows };
    return rows;
  } catch (error) {
    if (bankrCache) return bankrCache.rows;
    throw error;
  }
}

async function stonkUse(holdings: PartnerHolding[]): Promise<PartnerUse["baseStonk"]> {
  const rows = await Promise.all(
    holdings.map(async (holding) => {
      try {
        const launches = await stonkCount(holding.contractAddress);
        return { symbol: holding.symbol, launches };
      } catch {
        return { symbol: holding.symbol, launches: null };
      }
    }),
  );
  const answered = rows.filter((row) => row.launches != null);
  return {
    ok: answered.length > 0,
    rows,
    note: answered.length === 0
      ? "Base Stonk did not answer. Paired launches were not counted."
      : "These counts are tokens other people paired with the contracts. Allocra does not launch one.",
  };
}

async function stonkCount(address: string): Promise<number> {
  const key = address.toLowerCase();
  const cached = stonkCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.total;
  const url = `${STONK_URL}?chain=base&pair=${key}&limit=1`;
  try {
    const body = await readJson<{ total?: number }>(url);
    if (typeof body.total !== "number") throw new Error("Base Stonk omitted the count.");
    stonkCache.set(key, { at: Date.now(), total: body.total });
    return body.total;
  } catch (error) {
    if (cached) return cached.total;
    throw error;
  }
}

async function readJson<T>(url: string): Promise<T> {
  const response = await upstreamFetch(url);
  if (!response.ok) throw new Error(`${response.status}`);
  return (await response.json()) as T;
}
