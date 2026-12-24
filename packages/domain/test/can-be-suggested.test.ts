import { expect, test } from "vitest";
import { canBeSuggested } from "../src/index.ts";

const clear = { status: "clear" } as const;
const skipped = { status: "skipped" } as const;
const unsure = { status: "unsure" } as const;

test("BR-11-D ett recept med en osäker rad föreslås inte", () => {
  expect(canBeSuggested([clear, unsure])).toBe(false);
  expect(canBeSuggested([clear, skipped])).toBe(true);
});

test("BR-11-D ett recept utan någon säker rad föreslås inte", () => {
  expect(canBeSuggested([])).toBe(false);
  expect(canBeSuggested([skipped])).toBe(false);
});
