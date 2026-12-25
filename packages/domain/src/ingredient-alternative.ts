import { clearlySeparate } from "./ingredient-name.ts";
import { forPortions } from "./ingredient-words.ts";
import { readRow, type Understood } from "./read-row.ts";

const alternative = new RegExp(String.raw`^([^()]+?),? \(?eller ([^()]+?)(?:${forPortions})?\)?$`, "iu");

/** Reads "1 lök (eller 2 schalottenlökar)". The amount is for the first one, so the other one becomes a comment unless they have the same. */
export function otherAmount(original: string): Understood | undefined {
  const [, row = "", other = ""] = alternative.exec(original) ?? [];
  const first = readRow(row);
  const second = readRow(other);
  if (!first?.quantity || !second?.quantity) return undefined;
  const items = [...first.items, ...second.items];
  if (!clearlySeparate(items.map((name) => name.split(" ")))) return undefined;
  return hasSameAmount(first, second)
    ? { ...first, items, pick: "one", notes: [...first.notes, ...second.notes] }
    : { ...first, notes: [...first.notes, `eller ${other}`] };
}

const hasSameAmount = ({ quantity: first }: Understood, { quantity: second }: Understood) => first?.amount === second?.amount && first?.unit === second?.unit;
