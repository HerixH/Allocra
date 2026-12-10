import { composeIndex } from "./compose";
import type { ComposedIndex, Stock } from "./types";

export type ProtocolSpec = {
  id: string;
  name: string;
  prompt: string;
  stance: string;
};

export const PROTOCOLS: ProtocolSpec[] = [
  {
    id: "p-ai-5",
    name: "AI 5",
    prompt: "Create an index of the five strongest AI companies.",
    stance: "Equal-weight AI qualifiers. Strength is theme fit plus published reference capitalization, not an earnings rank.",
  },
  {
    id: "p-semis",
    name: "Semiconductors 8",
    prompt: "Top 8 semiconductor companies, equal weight.",
    stance: "Chip designers and semiconductor equipment names available as Base tokenized stocks.",
  },
  {
    id: "p-energy",
    name: "Energy 8",
    prompt: "Renewable energy and power companies, equal weight.",
    stance: "Solar, fuel cells, nuclear, and power producers. Fossil producers qualify only through the energy tag.",
  },
  {
    id: "p-mega",
    name: "Mega cap technology 7",
    prompt: "Top 7 mega cap technology companies, equal weight.",
    stance: "The mega cap technology names Coinbase has tokenized on Base.",
  },
];

export function composeProtocol(spec: ProtocolSpec, stocks: Stock[]): ComposedIndex {
  return composeIndex(spec.prompt, stocks, {
    id: spec.id,
    name: spec.name,
    creator: "Allocra",
  });
}

export function findProtocol(id: string): ProtocolSpec | undefined {
  return PROTOCOLS.find((spec) => spec.id === id);
}
