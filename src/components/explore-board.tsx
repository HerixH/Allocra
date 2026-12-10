"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Loader } from "@/components/loader";
import { beginRoute } from "@/components/route-progress";
import { percentFromBps, shortHash } from "@/lib/format";
import { metricsFor } from "@/lib/metrics";
import { loadLocalIndexes, removeLocalIndex } from "@/lib/storage";
import type { ComposedIndex, StoredIndex } from "@/lib/types";

type ProtocolCard = {
  id: string;
  stance: string;
  index: ComposedIndex;
};

export function ExploreBoard() {
  const router = useRouter();
  const [protocols, setProtocols] = useState<ProtocolCard[]>([]);
  const [local, setLocal] = useState<StoredIndex[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    setLocal(loadLocalIndexes());
    void fetch("/api/indexes")
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? "Could not load protocol indexes.");
        setProtocols(body.indexes as ProtocolCard[]);
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "Could not load protocol indexes.");
      });
  }, []);

  function confirmRemove() {
    if (!pending) return;
    removeLocalIndex(pending.id);
    setPending(null);
    setLocal(loadLocalIndexes());
  }

  const rows = [
    ...protocols.map((item) => ({ ...item, origin: "Protocol" as const })),
    ...local.map((index) => ({ id: index.id, stance: "Saved in this browser", index, origin: "Yours" as const })),
  ];

  return (
    <div className="page-title">
      <p className="kicker">Community and protocol</p>
      <h1>Indexes with the rules attached.</h1>
      <p className="lede">Compare methodologies, not marketing names. Coverage is the share of holdings with a published Chainlink reference value.</p>
      {error ? <div className="warning" style={{ marginTop: 16 }}><p>{error}</p></div> : null}
      <div className="table-wrap panel explore-panel" style={{ marginTop: 22 }}>
        <table className="explore-table">
          <thead>
            <tr>
              <th>Index</th>
              <th>Origin</th>
              <th className="num">Names</th>
              <th className="num">NAV</th>
              <th className="num">Max weight</th>
              <th>Rules</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const stats = metricsFor(row.index.holdings);
              const href = `/indexes/${row.id}`;
              return (
                <tr
                  key={row.id}
                  className="explore-row"
                  tabIndex={0}
                  onClick={() => { beginRoute(); router.push(href); }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") { beginRoute(); router.push(href); }
                  }}
                >
                  <td className="index-main" data-label="Index">
                    <Link href={href} className="link" onClick={(event) => event.stopPropagation()}>{row.index.name}</Link>
                    <div className="sub stance">{row.stance}</div>
                  </td>
                  <td data-label="Origin">{row.origin}</td>
                  <td className="num mono" data-label="Names">{stats.holdings}</td>
                  <td className="num mono" data-label="NAV">{Math.round(stats.navCoverage * 100)}%</td>
                  <td className="num mono" data-label="Max weight">{percentFromBps(stats.maxWeightBps)}</td>
                  <td className="mono hash-cell" data-label="Rules">{shortHash(row.index.rulesHash)}</td>
                  <td data-label="">
                    {row.origin === "Yours" ? (
                      <button
                        type="button"
                        className="text-remove"
                        onClick={(event) => {
                          event.stopPropagation();
                          setPending({ id: row.id, name: row.index.name });
                        }}
                      >
                        Remove
                      </button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && !error ? <Loader label="Loading the live compositions…" /> : null}
      </div>
      {pending ? (
        <ConfirmDialog
          message={`Remove ${pending.name} from this browser?`}
          onCancel={() => setPending(null)}
          onConfirm={confirmRemove}
        />
      ) : null}
    </div>
  );
}
