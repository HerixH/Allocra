export async function upstreamFetch(url: string | URL): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}
