import { metricsFor } from "@/lib/metrics";
import { composeProtocol, PROTOCOLS } from "@/lib/protocols";
import { getUniverse } from "@/lib/stocks";

export async function GET() {
  try {
    const universe = await getUniverse();
    const indexes = PROTOCOLS.map((spec) => {
      const index = composeProtocol(spec, universe.stocks);
      return {
        id: spec.id,
        stance: spec.stance,
        index,
        metrics: metricsFor(index.holdings),
      };
    });
    return Response.json({
      fetchedAt: universe.fetchedAt,
      stockCount: universe.stocks.length,
      indexes,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read the tokenized stock universe.";
    return Response.json({ error: message }, { status: 502 });
  }
}
