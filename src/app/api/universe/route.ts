import { getUniverse } from "@/lib/stocks";

export async function GET() {
  try {
    const universe = await getUniverse();
    return Response.json({
      fetchedAt: universe.fetchedAt,
      stocks: universe.stocks.map((stock) => ({
        contractAddress: stock.contractAddress,
        symbol: stock.symbol,
        name: stock.name,
        iconUrl: stock.iconUrl,
        totalSupply: stock.totalSupply,
        multiplier: stock.multiplier,
        navPrice: stock.navPrice,
        navPriceUpdatedAt: stock.navPriceUpdatedAt,
        themes: stock.themes,
        primaryThemes: stock.primaryThemes,
        description: stock.description,
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read the tokenized stock universe.";
    return Response.json({ error: message }, { status: 502 });
  }
}
