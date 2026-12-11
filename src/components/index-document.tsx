"use client";

import { useEffect, useMemo, useState } from "react";
import { CompanyMark } from "@/components/company-mark";
import { PartnerUsePanel } from "@/components/partner-use";
import { percentFromBps, compactNumber, money, shortAddress, shortHash, when } from "@/lib/format";
import { metricsFor } from "@/lib/metrics";
import { registrationCall } from "@/lib/registry";
import { markIndex, type MarkPoint } from "@/lib/storage";
import { THEME_LABEL } from "@/lib/themes";
import type { ComposedIndex } from "@/lib/types";

const STALE_MS = 1000 * 60 * 60 * 36;

export function IndexDocument({
  index,
  stockCount,
  actions,
}: {
  index: ComposedIndex;
  stockCount?: number;
  actions?: React.ReactNode;
}) {
  const metrics = metricsFor(index.holdings);
  const [mark, setMark] = useState<{ level: number | null; points: MarkPoint[] }>({ level: null, points: [] });
  const [copied, setCopied] = useState(false);
  const payload = useMemo(() => registrationCall(index), [index]);

  useEffect(() => {
    setMark(markIndex(index.id ?? `draft-${index.rulesHash}`, index.holdings));
  }, [index.id, index.rulesHash, index.holdings]);

  async function copyHash() {
    await navigator.clipboard.writeText(`0x${index.rulesHash}`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  return (
    <div className="stack">
      <section className="panel">
        <div className="row-between">
          <div>
            <p className="kicker">{index.creator}</p>
            <h2>{index.name}</h2>
            <p className="lede" style={{ marginTop: 10, fontSize: 16 }}>{index.summary}</p>
          </div>
        </div>
        {actions ? <div className="actions" style={{ marginTop: 16 }}>{actions}</div> : null}
        {index.notes.length > 0 ? <p className="quiet" style={{ marginTop: 12 }}>{index.notes.join(" ")}</p> : null}
      </section>

      <section className="metric-row">
        <div className="metric"><b>{index.holdings.length}</b><span>Holdings</span></div>
        <div className="metric"><b>{Math.round(metrics.navCoverage * 100)}%</b><span>Reference coverage</span></div>
        <div className="metric"><b>{metrics.effectiveNames.toFixed(1)}</b><span>Effective names</span></div>
        <div className="metric"><b>{percentFromBps(metrics.maxWeightBps)}</b><span>Largest target</span></div>
      </section>

      <section className="panel">
        <div className="level">
          <div>
            <p className="kicker">Reference level</p>
            <strong>{mark.level == null ? "—" : mark.level.toFixed(2)}</strong>
            <p className="quiet">
              {metrics.marked
                ? "100 is this browser’s first reference snapshot."
                : `${metrics.navCovered} of ${metrics.holdings} holdings have a NAV.`}
            </p>
            <p className="quiet">Rules hash <span className="mono">{shortHash(index.rulesHash)}</span></p>
          </div>
          <Sparkline points={mark.points} />
        </div>
        {metrics.staleNavs > 0 ? (
          <p className="quiet"> {metrics.staleNavs} reference value{metrics.staleNavs === 1 ? "" : "s"} last updated more than 36 hours ago.</p>
        ) : null}
      </section>

      <section className="panel">
        <div className="row-between">
          <h3>Target book</h3>
          <span className="quiet">{stockCount ? `${stockCount} names in the live universe` : "Base tokenized stocks"}</span>
        </div>
        {index.holdings.length === 0 ? (
          <p className="empty">No holdings. The theme map has no qualifier for this description.</p>
        ) : (
          <div className="table-wrap">
            <table className="mobile-cards">
              <thead>
                <tr>
                  <th>Name</th>
                  <th className="num">Weight</th>
                  <th className="num">NAV</th>
                  <th className="num">Ref. cap</th>
                  <th>Why it qualified</th>
                </tr>
              </thead>
              <tbody>
                {index.holdings.map((holding) => {
                  const stale = holding.navPriceUpdatedAt
                    ? Date.now() - Date.parse(holding.navPriceUpdatedAt) > STALE_MS
                    : false;
                  return (
                    <tr key={holding.contractAddress}>
                      <td className="index-main" data-label="Name">
                        <div className="name-cell">
                          <span className="identity">
                            <CompanyMark symbol={holding.symbol} name={holding.name} iconUrl={holding.iconUrl} />
                            <a className="link mono" href={`https://basescan.org/token/${holding.contractAddress}`} target="_blank" rel="noreferrer">
                              {holding.symbol}
                            </a>
                          </span>
                          <small>{holding.name}</small>
                          <small className="mono">{shortAddress(holding.contractAddress)}</small>
                          <div className="bar" aria-hidden="true"><span style={{ width: percentFromBps(holding.weightBps) }} /></div>
                        </div>
                      </td>
                      <td className="num mono" data-label="Weight">{percentFromBps(holding.weightBps)}</td>
                      <td className="num" data-label="NAV">
                        <div>{money(holding.navPrice)}</div>
                        <small className="sub">{stale ? "Stale · " : ""}{when(holding.navPriceUpdatedAt)}</small>
                      </td>
                      <td className="num mono" data-label="Ref. cap">{compactNumber(holding.referenceCap)}</td>
                      <td className="sub" data-label="Why">{qualifyLine(holding.reasons)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {index.holdings.length > 0 ? (
        <PartnerUsePanel
          holdings={index.holdings.map((holding) => ({
            symbol: holding.symbol,
            contractAddress: holding.contractAddress,
            weightBps: holding.weightBps,
          }))}
        />
      ) : null}

      <section className="panel">
        <div className="row-between">
          <h3>Methodology</h3>
          <button className="button secondary" type="button" onClick={copyHash}>{copied ? "Copied" : "Copy hash"}</button>
        </div>
        <dl className="rule-grid">
          <div><dt>Universe</dt><dd>Base tokenized stocks</dd></div>
          <div><dt>Qualify</dt><dd>{qualifyText(index)}</dd></div>
          <div><dt>Select</dt><dd>{index.rules.selection.order === "smallest_reference_cap" ? "Smallest" : "Top"} {index.rules.selection.count} · theme, then reference cap</dd></div>
          <div><dt>Weight</dt><dd>{index.rules.weighting === "equal" ? "Equal" : "Reference cap"} · max {percentFromBps(index.rules.maxSingleNameBps)}</dd></div>
          <div><dt>Rebalance</dt><dd>{percentFromBps(index.rules.rebalance.driftBps)} drift · you approve</dd></div>
          <div><dt>Custody</dt><dd>None</dd></div>
        </dl>
        <p className="quiet">NAVs are reference values. Earnings and yields are not in the feed.</p>
        <details className="fold">
          <summary>Registration call · not deployed</summary>
          <pre className="payload">{JSON.stringify(payload, null, 2)}</pre>
        </details>
      </section>
    </div>
  );
}

function qualifyText(index: ComposedIndex): string {
  if (index.rules.themes.length === 0) return "Full universe";
  const labels = index.rules.themes.map((theme) => THEME_LABEL[theme]);
  return index.rules.themeMatch === "all" ? labels.join(" and ") : labels.join(" or ");
}

function qualifyLine(reasons: string[]): string {
  const themes = reasons
    .filter((reason) => reason.startsWith("Primary") || reason.startsWith("Secondary"))
    .map((reason) => reason.replace(/^Primary |^Secondary /, "").replace(" qualifier", ""));
  const nav = reasons.some((reason) => reason.includes("reference value is published")) ? "NAV" : "No NAV";
  return [...themes, nav].join(" · ");
}

function Sparkline({ points }: { points: MarkPoint[] }) {
  if (points.length < 2) return <p className="quiet">Waiting for a second reading.</p>;
  const levels = points.map((point) => point.level);
  const min = Math.min(...levels);
  const max = Math.max(...levels);
  const span = Math.max(max - min, 0.25);
  const path = points
    .map((point, index) => {
      const x = (index / (points.length - 1)) * 100;
      const y = 30 - ((point.level - min) / span) * 26;
      return `${index === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
  return (
    <svg className="spark" viewBox="0 0 100 32" role="img" aria-label="Reference level path">
      <path d={path} />
    </svg>
  );
}
