import { upstreamFetch } from "@/lib/upstream";

const ALLOWED = /^https:\/\/metadata\.coinbase\.com\/equity_icons\/[a-f0-9]{64}\.png$/;
const icons = new Map<string, Uint8Array>();

export async function GET(request: Request) {
  const src = new URL(request.url).searchParams.get("src") ?? "";
  if (!ALLOWED.test(src)) {
    return new Response("Unknown icon", { status: 400 });
  }

  const cached = icons.get(src);
  if (cached) {
    return new Response(Buffer.from(cached), {
      headers: { "content-type": "image/png", "cache-control": "public, max-age=86400" },
    });
  }

  try {
    const upstream = await upstreamFetch(src);
    if (!upstream.ok) return new Response("Icon unavailable", { status: 404 });
    const bytes = new Uint8Array(await upstream.arrayBuffer());
    icons.set(src, bytes);
    return new Response(Buffer.from(bytes), {
      headers: { "content-type": "image/png", "cache-control": "public, max-age=86400" },
    });
  } catch {
    return new Response("Icon unavailable", { status: 404 });
  }
}
