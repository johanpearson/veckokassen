import { type CountedType, countedTypes, suggestedTags } from "@veckokassen/domain";
import { expect, test } from "vitest";
import { searchesInTurn } from "../src/index.ts";

/** With every chance from 0 up to 1. */
const allFor = (type: CountedType) => Array.from({ length: 20 }, (_, index) => searchesInTurn(type, index / 20));

test.each(["fisk", "kyckling", "nöt", "fläsk"] as const)("BR-11-A %s söks med olika varor, som alla räknas som den mattypen, och sist den vanligaste", (type) => {
  const wares = new Set(allFor(type).map(([first]) => first?.[1] ?? ""));
  expect(wares.size).toBeGreaterThanOrEqual(3);
  for (const item of wares) expect(suggestedTags({ minutes: 45, ingredients: [{ status: "clear", original: item, item }] }), item).toContain(type);
  expect(new Set(allFor(type).map((searches) => searches.at(-1))).size).toBe(1);
});

test("BR-11-A en vara som ReceptAPI kanske inte känner till söks som fritext, eftersom ett nej stänger källan", () => {
  const searches = new Set(countedTypes.flatMap((type) => allFor(type).flat()).map((search) => search.join("=")));
  expect([...searches].filter((search) => !search.startsWith("q=")).toSorted()).toEqual(["ingredient=kyckling", "ingredient=lax", "tag=vegetariskt"]);
});
