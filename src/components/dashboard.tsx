"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CompanyMark } from "@/components/company-mark";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Loader } from "@/components/loader";
import { money, percentFromBps, shortHash } from "@/lib/format";
import { metricsFor } from "@/lib/metrics";
import { loadLocalIndexes, removeLocalIndex } from "@/lib/storage";
import type { ComposedIndex, Holding } from "@/lib/types";

const SLICES = ["#1d4ed8", "#2f6bff", "#5b8def", "#8eb6ff", "#c5d9ff", "#163a8a", "#4c8dff", "#dbe7ff"];

export type DashboardBook = {
  id: string;
  stance: string;
  index: ComposedIndex;
};

export function Dashboard({
  books,
  stockCount,
  navCount,
  error,
}: {
  books: DashboardBook[];
  stockCount: number;
  navCount: number;
  error?: string;
}) {
  const [localBooks, setLocalBooks] = useState<DashboardBook[]>([]);
  const [selected, setSelected] = useState(books[0]?.id ?? "");
  const [pending, setPending] = useState<DashboardBook | null>(null);

  function refreshLocal() {
    setLocalBooks(
      loadLocalIndexes().map((index) => ({
        id: index.id,
        stance: "Saved in this browser",
        index,
      })),
    );
  }

  useEffect(() => {
    refreshLocal();
  }, []);

  const catalog = useMemo(() => [...books, ...localBooks], [books, localBooks]);
  const current = catalog.find((book) => book.id === selected) ?? catalog[0];

  function confirmRemove() {
    if (!pending) return;
    removeLocalIndex(pending.id);
    if (selected === pending.id) setSelected(books[0]?.id ?? "");
    setPending(null);
    refreshLocal();
  }

  if (error && catalog.length === 0) {
    return <div className="warning" style={{ marginTop: 24 }}><p>{error}</p></div>;
  }
  if (!current) return <Loader label="Loading the live universe…" />;

  const stats = metricsFor(current.index.holdings);
  const maxNav = Math.max(...current.index.holdings.map((holding) => holding.navPrice ?? 0), 1);

  return (
    <div className="dash">
      <div className="dash-head">
        <div>
          <h1 className="dash-title">Dashboard</h1>
          <p>
            {current.index.name} is the selected methodology. Targets are public. This screen does not hold a balance.
          </p>
        </div>
        <div className="actions">
          <Link className="button secondary" href={`/indexes/${current.id}`}>Open methodology</Link>
          <Link className="button" href="/create">Construct</Link>
        </div>
      </div>

      <div className="switcher" role="tablist" aria-label="Indexes">
        {books.map((book) => (
          <button key={book.id} type="button" data-on={book.id === current.id} onClick={() => setSelected(book.id)}>
            {book.index.name}
          </button>
        ))}
      </div>
      {localBooks.length > 0 ? (
        <div className="saved-row">
          <span className="saved-label">Saved in this browser</span>
          {localBooks.map((book) => (
            <span key={book.id} className="saved-chip" data-on={book.id === current.id}>
              <button type="button" className="saved-name" onClick={() => setSelected(book.id)}>
                {book.index.name}
              </button>
              <button type="button" className="text-remove" onClick={() => setPending(book)}>
                Remove
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <section className="kpi-grid">
        <Kpi label="Reference level" value={stats.marked ? "100.00" : "—"} note={stats.marked ? "Starts at 100. No backfilled path." : `${stats.navCovered} of ${stats.holdings} have a NAV`} tone={stats.marked ? "up" : undefined} />
        <Kpi label="NAV coverage" value={`${Math.round(stats.navCoverage * 100)}%`} note={`${navCount} published in the universe`} tone={stats.navCoverage === 1 ? "up" : undefined} />
        <Kpi label="Largest target" value={percentFromBps(stats.maxWeightBps)} note={`${stats.holdings} holdings · ${stats.effectiveNames.toFixed(1)} effective`} />
        <Kpi label="Drift band" value={percentFromBps(current.index.rules.rebalance.driftBps)} note="Wallet approval required" />
      </section>

      <section className="dash-main">
        <article className="panel">
          <div>
            <h3>Reference values</h3>
            <span className="quiet">Chainlink NAV · not a return</span>
            <p className="quiet">Rules hash <span className="mono">{shortHash(current.index.rulesHash)}</span></p>
          </div>
          <div className="nav-chart">
            <div className="nav-guides" aria-hidden="true">
              <span /><span /><span />
            </div>
            <div className="nav-col nav-scale" aria-hidden="true">
              <div className="nav-track">
                {[1, 0.5, 0].map((step) => (
                  <span key={step} className="nav-tick" style={{ bottom: `calc((100% - var(--plot-head)) * ${step})` }}>
                    {axisNav(maxNav * step)}
                  </span>
                ))}
              </div>
              <span className="nav-scale-mark" />
              <b>&nbsp;</b>
            </div>
            {current.index.holdings.map((holding, index) => {
              const share = holding.navPrice == null || maxNav <= 0 ? 0 : holding.navPrice / maxNav;
              const bar = holding.navPrice == null ? "8px" : `max(12px, calc((100% - var(--plot-head)) * ${share}))`;
              const label = holding.navPrice == null ? "—" : `${Math.round(share * 100)}%`;
              const ticker = holding.symbol.replace(/c$/, "");
              const navLabel = holding.navPrice == null ? "—" : money(holding.navPrice);
              return (
                <div
                  className="nav-col"
                  key={holding.symbol}
                  style={{ ["--bar" as string]: bar, ["--bar-fill" as string]: SLICES[index % SLICES.length] }}
                  role="img"
                  aria-label={`${ticker} ${navLabel}, ${label} of the tallest reference value`}
                >
                  <div className="nav-track">
                    <span className="nav-pct">
                      {navLabel}
                      {holding.navPrice == null ? null : <small>{label}</small>}
                    </span>
                    <i className={holding.navPrice == null ? "empty" : ""} />
                  </div>
                  <CompanyMark symbol={holding.symbol} name={holding.name} iconUrl={holding.iconUrl} size="sm" />
                  <b className="mono">{ticker}</b>
                </div>
              );
            })}
          </div>
          <p className="quiet">Each bar is marked with its published NAV and that value against the tallest name. The side scale measures the same dollars. A missing NAV stays flat. Nothing here is a backfilled price path.</p>
        </article>
        <article className="panel">
          <div className="row-between">
            <h3>Allocation</h3>
            <span className="quiet">{current.index.rules.weighting === "equal" ? "Equal weight" : "Reference cap"}</span>
          </div>
          <div className="donut-wrap">
            <div className="donut" style={{ background: donutBackground(current.index.holdings) }}>
              <span>
                <strong>{current.index.holdings.length}</strong>
                <small>names</small>
              </span>
            </div>
            <ul className="legend">
              {current.index.holdings.map((holding, index) => (
                <li key={holding.symbol}>
                  <i style={{ background: SLICES[index % SLICES.length] }} />
                  <span className="identity">
                    <CompanyMark symbol={holding.symbol} name={holding.name} iconUrl={holding.iconUrl} size="sm" />
                    <span className="mono">{holding.symbol.replace(/c$/, "")}</span>
                  </span>
                  <span>{percentFromBps(holding.weightBps)}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>
      </section>

      <section className="watch-row">
        {current.index.holdings.map((holding) => (
          <a key={holding.symbol} className="watch" href={`https://basescan.org/token/${holding.contractAddress}`} target="_blank" rel="noreferrer">
            <header>
              <span className="identity">
                <CompanyMark symbol={holding.symbol} name={holding.name} iconUrl={holding.iconUrl} />
                <b className="mono">{holding.symbol}</b>
              </span>
              <span className="tag">{percentFromBps(holding.weightBps)}</span>
            </header>
            <div className="sub">{holding.name}</div>
            <strong>{money(holding.navPrice)}</strong>
            <span className="quiet">{holding.navPrice == null ? "No reference value" : "Published NAV"}</span>
          </a>
        ))}
      </section>

      <section className="lower">
        <article className="panel">
          <div className="row-between">
            <h3>Target book</h3>
            <Link className="link" href={`/indexes/${current.id}`}>View all</Link>
          </div>
          {current.index.holdings.map((holding) => (
            <div className="hold-row" key={holding.symbol}>
              <div className="identity">
                <CompanyMark symbol={holding.symbol} name={holding.name} iconUrl={holding.iconUrl} />
                <div>
                  <b className="mono">{holding.symbol}</b>
                  <div className="sub">{holding.name}</div>
                  <div className="bar"><span style={{ width: percentFromBps(holding.weightBps) }} /></div>
                </div>
              </div>
              <div className="num">
                <b>{percentFromBps(holding.weightBps)}</b>
                <div className="sub">{money(holding.navPrice)}</div>
              </div>
            </div>
          ))}
        </article>
        <article className="panel">
          <h3>Rules in force</h3>
          <div className="event"><i>01</i><div><b>Rebalance</b><p>Propose a new target after {percentFromBps(current.index.rules.rebalance.driftBps)} of drift. You approve the transaction.</p></div></div>
          <div className="event"><i>02</i><div><b>Weighting</b><p>{current.stance}</p></div></div>
          <div className="event"><i>03</i><div><b>Custody</b><p>Allocra holds none of these tokens. The registry records the hash and the targets.</p></div></div>
        </article>
        <article className="panel">
          <h3>Universe</h3>
          <div className="event"><i>B</i><div><b>{stockCount} tokenized stocks</b><p>Positive supply on Base, read from the Tokenized Stocks API.</p></div></div>
          <div className="event"><i>N</i><div><b>{navCount} reference values</b><p>Chainlink NAVs currently published. The rest stay blank.</p></div></div>
          <div className="event"><i>R</i><div><b>Registry not deployed</b><p>The createIndex call is ready. The contract still holds nothing.</p></div></div>
        </article>
      </section>
      {pending ? (
        <ConfirmDialog
          message={`Remove ${pending.index.name} from this browser?`}
          onCancel={() => setPending(null)}
          onConfirm={confirmRemove}
        />
      ) : null}
    </div>
  );
}

function axisNav(value: number): string {
  if (value <= 0) return "$0";
  if (value >= 100) return `$${Math.round(value).toLocaleString("en-US")}`;
  return `$${value.toFixed(0)}`;
}

function Kpi({ label, value, note, tone }: { label: string; value: string; note: string; tone?: "up" | "down" }) {
  return (
    <article className="kpi">
      <div className="kpi-label">{label}</div>
      <b className={tone}>{value}</b>
      <span>{note}</span>
    </article>
  );
}

function donutBackground(holdings: Holding[]): string {
  if (holdings.length === 0) return "var(--track)";
  let cursor = 0;
  const stops = holdings.map((holding, index) => {
    const start = cursor;
    cursor += holding.weightBps / 100;
    return `${SLICES[index % SLICES.length]} ${start}% ${cursor}%`;
  });
  return `conic-gradient(${stops.join(", ")})`;
}
