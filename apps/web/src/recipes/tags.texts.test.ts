import type { RecipeTag } from "@veckokassen/domain";
import { expect, test } from "vitest";
import { tagsTexts } from "./tags.texts";

test.each<[readonly RecipeTag[], number, string]>([
  [["fisk", "enkel"], 40, "Fisk, enkelt"],
  [["nöt", "fläsk", "enkel", "matlåda"], 30, "Nöt, fläsk, snabbt, enkelt, bra matlåda"],
  [["annat", "långkok"], 180, "Annan mattyp, långkok"],
  [["enkel"], 31, "Osäker mattyp, enkelt"],
  [[], 45, "Osäker mattyp"],
])("BR-1-C taggarna %j på %s minuter skrivs %s", (tags, minutes, text) => {
  expect(tagsTexts.summary({ tags, minutes })).toBe(text);
});
