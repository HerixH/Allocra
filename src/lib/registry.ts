import type { ComposedIndex } from "./types";

export function registrationCall(index: Pick<ComposedIndex, "name" | "rulesHash" | "holdings">) {
  return {
    chainId: 8453,
    network: "Base",
    contract: "IndexRegistry",
    deployed: false,
    method: "createIndex",
    args: {
      name: index.name,
      rulesHash: `0x${index.rulesHash}`,
      allocations: index.holdings.map((holding) => ({
        token: holding.contractAddress,
        symbol: holding.symbol,
        weightBps: holding.weightBps,
      })),
    },
  };
}
