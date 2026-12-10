"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { IndexDocument } from "@/components/index-document";
import { Loader } from "@/components/loader";
import { beginRoute } from "@/components/route-progress";
import { readLocalIndex, removeLocalIndex, saveLocalIndex } from "@/lib/storage";
import type { ComposedIndex } from "@/lib/types";

export function IndexViewer() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;
  const [index, setIndex] = useState<ComposedIndex | null>(null);
  const [stockCount, setStockCount] = useState<number | undefined>();
  const [stance, setStance] = useState("");
  const [error, setError] = useState("");
  const [origin, setOrigin] = useState<"local" | "protocol">("protocol");
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const local = readLocalIndex(id);
    if (local) {
      setIndex(local);
      setOrigin("local");
      setStance("Saved in this browser.");
      return;
    }
    void fetch(`/api/indexes/${id}`)
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? "This index is not on the protocol list or in this browser.");
        setIndex({ ...body.index, id });
        setStockCount(body.stockCount);
        setStance(body.stance);
        setOrigin("protocol");
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : "This index could not be loaded.");
      });
  }, [id]);

  function saveCopy() {
    if (!index) return;
    const stored = saveLocalIndex({ ...index, id: undefined }, index.creator, index.name);
    beginRoute();
    router.push(`/indexes/${stored.id}`);
  }

  function confirmRemove() {
    removeLocalIndex(id);
    beginRoute();
    router.push("/");
  }

  if (error) {
    return (
      <div className="page-title">
        <div className="warning"><p>{error}</p></div>
        <p style={{ marginTop: 16 }}><Link className="link" href="/explore">Back to explore</Link></p>
      </div>
    );
  }

  if (!index) return <Loader label="Loading the methodology…" />;

  return (
    <div className="page-title">
      <p className="quiet">{stance}</p>
      <IndexDocument
        index={index}
        stockCount={stockCount}
        actions={
          origin === "protocol" ? (
            <button className="button" type="button" onClick={saveCopy}>Save a snapshot in this browser</button>
          ) : (
            <button className="button secondary" type="button" onClick={() => setConfirming(true)}>Remove from this browser</button>
          )
        }
      />
      {confirming ? (
        <ConfirmDialog
          message={`Remove ${index.name} from this browser?`}
          onCancel={() => setConfirming(false)}
          onConfirm={confirmRemove}
        />
      ) : null}
    </div>
  );
}
