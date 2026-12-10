export function percentFromBps(bps: number): string {
  return `${(bps / 100).toFixed(2)}%`;
}

export function money(value?: number): string {
  if (value == null || Number.isNaN(value)) return "—";
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 100 ? 2 : 4,
  });
}

export function compactNumber(value?: number): string {
  if (value == null || value === 0 || Number.isNaN(value)) return "—";
  return value.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 2 });
}

export function shortAddress(address: string): string {
  if (address.length < 12) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function shortHash(hash: string): string {
  const value = hash.startsWith("0x") ? hash.slice(2) : hash;
  return `0x${value.slice(0, 8)}…${value.slice(-6)}`;
}

export function when(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
