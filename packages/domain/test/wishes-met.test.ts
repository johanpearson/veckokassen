import { expect, test } from "vitest";
import { noWishes, wishesMet } from "../src/index.ts";

const recipe = { minutes: 20, tags: ["matlåda", "enkel", "vego"], servings: 2, ingredients: [] } as const;

test("BR-1-C säger vilka av de valda önskemålen receptet uppfyller, i samma ordning som under Gärna", () => {
  expect(wishesMet(recipe, { ...noWishes, matlåda: true, långkok: true, enkel: true, snabb: true })).toEqual(["snabb", "enkel", "matlåda"]);
  expect(wishesMet(recipe, { ...noWishes, matlåda: true })).toEqual(["matlåda"]);
  expect(wishesMet(recipe, noWishes)).toEqual([]);
});

test("BR-4-E säger inget om näring som inte är känd", () => {
  expect(wishesMet(recipe, { ...noWishes, snabb: true, kalorisnål: true, proteinrik: true })).toEqual(["snabb"]);
});
