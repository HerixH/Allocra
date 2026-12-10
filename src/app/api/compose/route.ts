import { composeIndex } from "@/lib/compose";
import { getUniverse } from "@/lib/stocks";

export async function POST(request: Request) {
  let body: { prompt?: string; name?: string; creator?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send a JSON body with a prompt." }, { status: 400 });
  }

  const prompt = String(body.prompt ?? "").trim();
  if (prompt.length < 8 || prompt.length > 500) {
    return Response.json({ error: "Describe the index in 8 to 500 characters." }, { status: 400 });
  }

  try {
    const universe = await getUniverse();
    const index = composeIndex(prompt, universe.stocks, {
      name: body.name?.trim() || undefined,
      creator: body.creator?.trim() || undefined,
    });
    return Response.json({
      index,
      fetchedAt: universe.fetchedAt,
      stockCount: universe.stocks.length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read the tokenized stock universe.";
    return Response.json({ error: message }, { status: 502 });
  }
}
