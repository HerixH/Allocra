"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { IndexDocument } from "@/components/index-document";
import { Loader } from "@/components/loader";
import { beginRoute } from "@/components/route-progress";
import { saveLocalIndex } from "@/lib/storage";
import type { ComposedIndex } from "@/lib/types";

type ComposeResponse = {
  index: ComposedIndex;
  stockCount: number;
  error?: string;
};

export function Creator() {
  const params = useSearchParams();
  const router = useRouter();
  const initial = params.get("prompt") ?? "Create an index of the five strongest AI companies.";
  const [prompt, setPrompt] = useState(initial);
  const [name, setName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [creator, setCreator] = useState("");
  const [result, setResult] = useState<ComposeResponse | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function construct(nextPrompt = prompt) {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/compose", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prompt: nextPrompt }),
      });
      const body = (await response.json()) as ComposeResponse;
      if (!response.ok || !body.index) {
        setResult(null);
        setError(body.error ?? "The index could not be constructed.");
        return;
      }
      setResult(body);
      if (!nameTouched) setName(body.index.name);
    } catch {
      setError("The constructor did not respond.");
    } finally {
      setPending(false);
    }
  }

  useEffect(() => {
    void construct(initial);
    // The first composition follows the incoming prompt. Later edits wait for Construct.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  function publish() {
    if (!result || result.index.status !== "ready") return;
    const stored = saveLocalIndex(result.index, creator || "You", name || result.index.name);
    beginRoute();
    router.push(`/indexes/${stored.id}`);
  }

  return (
    <div className="page-title">
      <p className="kicker">Index creator</p>
      <h1>Write a rule. See the book.</h1>
      <div className="split" style={{ marginTop: 22 }}>
        <form
          className="panel"
          onSubmit={(event) => {
            event.preventDefault();
            void construct();
          }}
        >
          <label className="field">
            <span>Description</span>
            <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} />
          </label>
          <label className="field">
            <span>Index name</span>
            <input value={name} onChange={(event) => { setNameTouched(true); setName(event.target.value); }} placeholder="Named after construction" />
          </label>
          <label className="field">
            <span>Creator</span>
            <input value={creator} onChange={(event) => setCreator(event.target.value)} placeholder="You" />
          </label>
          <div className="actions">
            <button className="button" type="submit" disabled={pending}>{pending ? "Reading universe…" : "Construct"}</button>
            <button className="button secondary" type="button" disabled={!result || result.index.status !== "ready"} onClick={publish}>
              Save in this browser
            </button>
          </div>
          <p className="quiet" style={{ marginTop: 12 }}>
            Saved indexes stay on this device until the Base registry is deployed. Nothing is sent to a custodian.
          </p>
        </form>
        <div>
          {error ? <div className="warning"><p>{error}</p></div> : null}
          {result ? (
            <IndexDocument
              index={{ ...result.index, name: name.trim() || result.index.name, creator: creator.trim() || result.index.creator }}
              stockCount={result.stockCount}
            />
          ) : pending ? (
            <Loader label="Reading token contracts, supplies, multipliers, and reference values." />
          ) : null}
        </div>
      </div>
    </div>
  );
}
