import type { NextConfig } from "next";

const undici = process.getBuiltinModule?.("undici") as {
  Agent: new (options: { connectTimeout: number; headersTimeout: number; bodyTimeout: number }) => unknown;
  setGlobalDispatcher: (dispatcher: unknown) => void;
} | undefined;

if (undici) {
  undici.setGlobalDispatcher(new undici.Agent({
    connectTimeout: 30_000,
    headersTimeout: 30_000,
    bodyTimeout: 30_000,
  }));
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
