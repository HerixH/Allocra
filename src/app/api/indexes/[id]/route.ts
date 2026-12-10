import { metricsFor } from "@/lib/metrics";
import { composeProtocol, findProtocol } from "@/lib/protocols";
import { getUniverse } from "@/lib/stocks";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const spec = findProtocol(id);
  if (!spec) return Response.json({ error: "Unknown protocol index." }, { status: 404 });

  try {
    const universe = await getUniverse();
    const index = composeProtocol(spec, universe.stocks);
    return Response.json({
      stance: spec.stance,
      index,
      metrics: metricsFor(index.holdings),
      fetchedAt: universe.fetchedAt,
      stockCount: universe.stocks.length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read the tokenized stock universe.";
    return Response.json({ error: message }, { status: 502 });
  }
}
