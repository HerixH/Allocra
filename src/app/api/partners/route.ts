import { isContractAddress, readPartnerUse, type PartnerHolding } from "@/lib/partners";

export async function POST(request: Request) {
  let body: { holdings?: PartnerHolding[] };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "The book could not be read." }, { status: 400 });
  }
  const holdings = Array.isArray(body.holdings) ? body.holdings : [];
  if (holdings.length === 0 || holdings.length > 20) {
    return Response.json({ error: "A book needs between 1 and 20 names for this check." }, { status: 400 });
  }
  const clean: PartnerHolding[] = [];
  for (const holding of holdings) {
    if (!holding || typeof holding.symbol !== "string" || !isContractAddress(holding.contractAddress)) {
      return Response.json({ error: "A holding is missing a contract address." }, { status: 400 });
    }
    const weightBps = Number(holding.weightBps);
    if (!Number.isInteger(weightBps) || weightBps < 0 || weightBps > 10_000) {
      return Response.json({ error: "A weight is not in basis points." }, { status: 400 });
    }
    clean.push({
      symbol: holding.symbol.slice(0, 24),
      contractAddress: holding.contractAddress,
      weightBps,
    });
  }
  const use = await readPartnerUse(clean);
  return Response.json(use);
}
