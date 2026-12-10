import { Dashboard } from "@/components/dashboard";
import { composeProtocol, PROTOCOLS } from "@/lib/protocols";
import { getUniverse } from "@/lib/stocks";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  try {
    const universe = await getUniverse();
    const books = PROTOCOLS.map((spec) => ({
      id: spec.id,
      stance: spec.stance,
      index: composeProtocol(spec, universe.stocks),
    }));
    const navCount = universe.stocks.filter((stock) => stock.navPrice != null).length;
    return <Dashboard books={books} stockCount={universe.stocks.length} navCount={navCount} />;
  } catch (error) {
    const message = error instanceof Error ? error.message : "The tokenized stock universe is unavailable.";
    return <Dashboard books={[]} stockCount={0} navCount={0} error={message} />;
  }
}
