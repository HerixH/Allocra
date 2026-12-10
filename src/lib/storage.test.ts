import assert from "node:assert/strict";
import test from "node:test";
import { listedBooks } from "./storage.ts";

const book = (id: string, rulesHash: string) => ({ id, index: { rulesHash } });

test("the switcher keeps one tab per rules hash and leads with protocol indexes", () => {
  const protocols = [book("p-ai-5", "hash-ai"), book("p-energy", "hash-energy")];
  const saved = [
    book("u-1", "hash-ai"),
    book("u-2", "hash-ai-10"),
    book("u-3", "hash-ai"),
    book("u-4", "hash-energy"),
    book("u-5", "hash-ai-6"),
    book("u-6", "hash-ai-6"),
  ];

  assert.deepEqual(
    listedBooks(protocols, saved).map((item) => item.id),
    ["p-ai-5", "p-energy", "u-2", "u-5"],
  );
});
