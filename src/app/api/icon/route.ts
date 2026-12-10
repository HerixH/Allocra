const ALLOWED = /^https:\/\/metadata\.coinbase\.com\/equity_icons\/[a-f0-9]{64}\.png$/;

export async function GET(request: Request) {
  const src = new URL(request.url).searchParams.get("src") ?? "";
  if (!ALLOWED.test(src)) {
    return new Response("Unknown icon", { status: 400 });
  }

  const upstream = await fetch(src, { next: { revalidate: 86_400 } });
  if (!upstream.ok) {
    return new Response("Icon unavailable", { status: 502 });
  }

  return new Response(await upstream.arrayBuffer(), {
    headers: {
      "content-type": "image/png",
      "cache-control": "public, max-age=86400",
    },
  });
}
