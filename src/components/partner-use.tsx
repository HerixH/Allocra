"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Loader } from "@/components/loader";
import { percentFromBps } from "@/lib/format";
import type { PartnerHolding, PartnerUse } from "@/lib/partners";
import { largestRemainder } from "@/lib/weights";

export function PartnerUsePanel({ holdings }: { holdings: PartnerHolding[] }) {
  const [result, setResult] = useState<PartnerUse | null>(null);
  const [error, setError] = useState("");
  const key = holdings.map((holding) => `${holding.contractAddress}:${holding.weightBps}`).join("|");

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError("");
    void readPartners(holdings, controller.signal)
      .then((body) => {
        if (!controller.signal.aborted) setResult(body);
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Bankr and Base Stonk could not be checked.");
        }
      });
    return () => controller.abort();
    // The key is the book. Rebuilding `holdings` each render must not refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <section className="panel">
      <h3>Bankr and Base Stonk</h3>
      {error ? <p className="quiet">{error}</p> : null}
      {!error && !result ? <Loader label="Checking this book against Bankr and Base Stonk…" /> : null}
      {result ? <VenueReading holdings={holdings} result={result} /> : null}
    </section>
  );
}

async function readPartners(holdings: PartnerHolding[], signal: AbortSignal): Promise<PartnerUse> {
  let last: PartnerUse | null = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await fetch("/api/partners", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ holdings }),
      signal,
    });
    const body = (await response.json()) as PartnerUse & { error?: string };
    if (!response.ok) throw new Error(body.error ?? "Bankr and Base Stonk could not be checked.");
    last = body;
    if (!emptyReading(body) || attempt === 1) return body;
  }
  return last as PartnerUse;
}

function emptyReading(body: PartnerUse) {
  const stonkMissed = body.baseStonk.rows.every((row) => row.launches == null);
  return !body.bankr.ok && stonkMissed;
}

function VenueReading({ holdings, result }: { holdings: PartnerHolding[]; result: PartnerUse }) {
  const [copied, setCopied] = useState(false);
  const basket = bankrBasket(holdings, result);
  async function copyMessage() {
    if (!basket) return;
    await navigator.clipboard.writeText(basket.message);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }
  return (
    <div className="venue">
      <dl className="venue-stats">
        <div>
          <dt>Bankr</dt>
          <dd>{result.bankr.fits ? "This book fits" : result.bankr.ok ? "This book does not fit" : "No reading"}</dd>
        </div>
        <div>
          <dt>Eligible names</dt>
          <dd>{result.bankr.ok ? `${result.bankr.eligible.length} of ${holdings.length}` : "—"}</dd>
        </div>
      </dl>
      <div>
        <p className="venue-label">Base Stonk launches</p>
        <div className="chip-row">
          {result.baseStonk.rows.map((row) => (
            <span key={row.symbol}>{row.symbol}<b>{row.launches == null ? "—" : row.launches}</b></span>
          ))}
        </div>
      </div>
      {basket ? (
        <div>
          <p className="venue-label">{result.bankr.fits ? "This basket" : "Basket Bankr can take"}</p>
          <div className="chip-row">
            {basket.rows.map((row) => (
              <span key={row.symbol}>{row.symbol}<b>{percentFromBps(row.weightBps)}</b></span>
            ))}
          </div>
        </div>
      ) : null}
      <p className="quiet" style={{ margin: 0 }}>{result.bankr.note}</p>
      {result.baseStonk.ok ? (
        <p className="quiet" style={{ margin: 0 }}>The launch counts are tokens other people paired with these contracts. Allocra does not launch one.</p>
      ) : (
        <p className="quiet" style={{ margin: 0 }}>{result.baseStonk.note}</p>
      )}
      <div className="venue-actions">
        {basket ? (
          <button className="button secondary" type="button" onClick={() => void copyMessage()}>
            {copied ? "Copied" : "Copy the Bankr message"}
          </button>
        ) : null}
        {basket && !result.bankr.fits ? (
          <Link className="button secondary" href={`/create?prompt=${encodeURIComponent(basket.prompt)}`}>Open this basket</Link>
        ) : null}
        <a className="link" href="https://bankr.bot" target="_blank" rel="noreferrer">Open Bankr</a>
        <a className="link" href="https://basestonk.io" target="_blank" rel="noreferrer">Open Base Stonk</a>
      </div>
    </div>
  );
}

function bankrBasket(holdings: PartnerHolding[], result: PartnerUse) {
  if (!result.bankr.ok) return null;
  const eligible = new Set(result.bankr.eligible);
  const rows = holdings.filter((holding) => eligible.has(holding.symbol));
  if (rows.length < 2 || rows.length > 20) return null;
  const weights = largestRemainder(rows.map((row) => row.weightBps));
  if (weights.some((weight) => weight < 100)) return null;
  const named = rows.map((row, index) => ({ symbol: row.symbol, weightBps: weights[index] ?? 0 }));
  const list = joinAnd(named.map((row) => row.symbol));
  return {
    rows: named,
    prompt: `Equal weight ${list}.`,
    message: `create an index on Base named Basket ${named.length}, ticker BK${named.length}, equal weight ${list}, manual rebalance, index fee 50 bps, holders share 0, first buy 105 USDC`,
  };
}

function joinAnd(symbols: string[]) {
  if (symbols.length <= 1) return symbols[0] ?? "";
  return `${symbols.slice(0, -1).join(", ")} and ${symbols[symbols.length - 1]}`;
}

