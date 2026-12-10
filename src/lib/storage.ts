import type { ComposedIndex, Holding, StoredIndex } from "./types";

const INDEX_KEY = "allocra.indexes.v1";
const LEGACY_INDEX_KEY = "indexforge.indexes.v1";
const MARK_KEY = "allocra.marks.v1";
const LEGACY_MARK_KEY = "indexforge.marks.v1";

export type MarkPoint = { t: string; level: number };

export type MarkBook = {
  bases: Record<string, number>;
  points: MarkPoint[];
};

type MarkStore = Record<string, MarkBook>;

function readStored(key: string, legacyKey: string): string | null {
  const current = window.localStorage.getItem(key);
  if (current) return current;
  const legacy = window.localStorage.getItem(legacyKey);
  if (!legacy) return null;
  window.localStorage.setItem(key, legacy);
  window.localStorage.removeItem(legacyKey);
  return legacy;
}

export function loadLocalIndexes(): StoredIndex[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = readStored(INDEX_KEY, LEGACY_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredIndex[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalIndex(index: ComposedIndex, creator: string, name: string): StoredIndex {
  const stored: StoredIndex = {
    ...index,
    id: index.id && index.id.startsWith("u-") ? index.id : `u-${crypto.randomUUID().slice(0, 8)}`,
    name: name.trim() || index.name,
    creator: creator.trim() || "You",
    createdAt: new Date().toISOString(),
    origin: "local",
  };
  const existing = loadLocalIndexes().filter((item) => item.id !== stored.id);
  window.localStorage.setItem(INDEX_KEY, JSON.stringify([stored, ...existing]));
  return stored;
}

export function readLocalIndex(id: string): StoredIndex | undefined {
  return loadLocalIndexes().find((item) => item.id === id);
}

export function removeLocalIndex(id: string): void {
  if (typeof window === "undefined") return;
  const next = loadLocalIndexes().filter((item) => item.id !== id);
  window.localStorage.setItem(INDEX_KEY, JSON.stringify(next));
  const marks = readMarks();
  if (marks[id]) {
    delete marks[id];
    writeMarks(marks);
  }
}

/** Protocol books first. A saved copy is listed only when its rules hash is not already shown. */
export function listedBooks<T extends { index: { rulesHash: string } }>(protocols: T[], saved: T[]): T[] {
  const seen = new Set(protocols.map((book) => book.index.rulesHash));
  const extra = saved.filter((book) => {
    if (seen.has(book.index.rulesHash)) return false;
    seen.add(book.index.rulesHash);
    return true;
  });
  return [...protocols, ...extra];
}

function readMarks(): MarkStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = readStored(MARK_KEY, LEGACY_MARK_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as MarkStore;
  } catch {
    return {};
  }
}

function writeMarks(store: MarkStore) {
  window.localStorage.setItem(MARK_KEY, JSON.stringify(store));
}

export function markIndex(id: string, holdings: Holding[]): { level: number | null; points: MarkPoint[] } {
  const ready = holdings.length > 0 && holdings.every((holding) => holding.navPrice != null && holding.navPrice > 0);
  if (!ready) return { level: null, points: readMarks()[id]?.points ?? [] };

  const store = readMarks();
  const current = store[id] ?? { bases: {}, points: [] };
  if (Object.keys(current.bases).length === 0) {
    current.bases = Object.fromEntries(holdings.map((holding) => [holding.symbol, holding.navPrice as number]));
    current.points = [{ t: new Date().toISOString(), level: 100 }];
    store[id] = current;
    writeMarks(store);
    return { level: 100, points: current.points };
  }

  const level = holdings.reduce((sum, holding) => {
    const base = current.bases[holding.symbol];
    if (!base) return sum;
    return sum + (holding.weightBps / 10_000) * ((holding.navPrice as number) / base);
  }, 0) * 100;

  const rounded = Math.round(level * 100) / 100;
  const last = current.points[current.points.length - 1];
  if (!last || Math.abs(last.level - rounded) >= 0.01) {
    current.points = [...current.points, { t: new Date().toISOString(), level: rounded }].slice(-48);
    store[id] = current;
    writeMarks(store);
  }
  return { level: rounded, points: current.points };
}
