import { expect, test } from "vitest";
import { draftFor } from "./draft-of";
import { importedTexts } from "./imported.texts";

test.each([
  [1, "1 klyfta vitlök"],
  [1.5, "1,5 klyftor vitlök"],
  [2, "2 klyftor vitlök"],
])("BR-11-B %s klyftor skrivs i rätt form", (amount, text) => {
  expect(importedTexts.understood(draftFor({ confident: true, original: "", item: "vitlök", amount, unit: "klyfta" }))).toBe(text);
});
