"use client";

import { useEffect, useMemo, useState } from "react";
import { CompanyMark } from "@/components/company-mark";
import { Loader } from "@/components/loader";
import { compactNumber, money, shortAddress, when } from "@/lib/format";
import { THEME_LABEL } from "@/lib/themes";
import type { Stock, Theme } from "@/lib/types";

const FILTERS: Theme[] = ["ai", "semiconductor", "energy", "healthcare", "financial", "dividend", "mega", "quantum", "space"];

export function UniverseBrowser() {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [fetchedAt, setFetchedAt] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState<Theme | "all">("all");
  const [navOnly, setNavOnly] = useState(false);

  useEffect(() => {
    void fetch("/api/universe")
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? "Could not load tokenized stocks.");
        setStocks(body.stocks as Stock[]);
        setFetchedAt(body.fetchedAt);
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "Could not load tokenized stocks.");
      });
  }, []);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return stocks.filter((stock) => {
      if (theme !== "all" && !stock.themes.includes(theme)) return false;
      if (navOnly && stock.navPrice == null) return false;
      if (!needle) return true;
      return `${stock.symbol} ${stock.name}`.toLowerCase().includes(needle);
    });
  }, [stocks, query, theme, navOnly]);

  return (
    <div className="page-title">
      <p className="kicker">Tokenized Stocks API</p>
      <h1>The universe the rules can see.</h1>
      <p className="lede">
        Live contracts, supplies, multipliers, and Chainlink reference values from Coinbase on Base.
        {fetchedAt ? ` Read ${when(fetchedAt)}.` : ""} A missing NAV is left blank.
      </p>
      {error ? <div className="warning" style={{ marginTop: 16 }}><p>{error}</p></div> : null}
      <div style={{ marginTop: 18 }}>
        <input className="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search ticker or company" aria-label="Search tokenized stocks" />
        <div className="filters">
          <button type="button" data-on={theme === "all"} onClick={() => setTheme("all")}>All</button>
          {FILTERS.map((item) => (
            <button key={item} type="button" data-on={theme === item} onClick={() => setTheme(item)}>{THEME_LABEL[item]}</button>
          ))}
          <button type="button" data-on={navOnly} onClick={() => setNavOnly((value) => !value)}>Has reference value</button>
        </div>
      </div>
      <p className="quiet">{visible.length} shown · {stocks.length} with a positive supply</p>
      <div className="table-wrap panel">
        <table className="mobile-cards">
          <thead>
            <tr>
              <th>Token</th>
              <th>Themes</th>
              <th className="num">NAV</th>
              <th className="num">Supply</th>
              <th className="num">Multiplier</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((stock) => (
              <tr key={stock.contractAddress}>
                <td className="index-main" data-label="Token">
                  <span className="identity">
                    <CompanyMark symbol={stock.symbol} name={stock.name} iconUrl={stock.iconUrl} />
                    <span>
                      <a className="link mono" href={`https://basescan.org/token/${stock.contractAddress}`} target="_blank" rel="noreferrer">{stock.symbol}</a>
                      <div className="sub">{stock.name}</div>
                      <div className="sub mono">{shortAddress(stock.contractAddress)}</div>
                    </span>
                  </span>
                </td>
                <td className="sub" data-label="Themes">{stock.themes.length ? stock.themes.map((item) => THEME_LABEL[item]).join(", ") : "Untagged"}</td>
                <td className="num" data-label="NAV">{money(stock.navPrice)}</td>
                <td className="num mono" data-label="Supply">{compactNumber(stock.totalSupply)}</td>
                <td className="num mono" data-label="Multiplier">{stock.multiplier?.toFixed(4) ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {stocks.length === 0 && !error ? <Loader label="Reading the token list…" /> : null}
      </div>
    </div>
  );
}
