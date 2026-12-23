import { expect, test } from "vitest";
import { type CheckedRecipe, sampleOf } from "./sample";

const recipe = (id: string, changes: Partial<CheckedRecipe> = {}): CheckedRecipe => ({ id, title: id, url: null, householdId: null, ingredients: [], check: undefined, ...changes });
const pack = Array.from({ length: 71 }, (_, index) => recipe(`00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`));
const imports = (count: number) => Array.from({ length: count }, (_, index) => recipe(`import-${index}`, { householdId: "a", url: `https://exempel.se/${index}` }));
const idsOf = (recipes: readonly CheckedRecipe[]) => recipes.map(({ id }) => id);

test("BR-11-D stickprovet är alla importerade och resten ur startpaketet, 50 tillsammans", () => {
  const { imported, starter } = sampleOf([...pack, ...imports(14)]);
  expect(idsOf(imported)).toEqual(idsOf(imports(14)));
  expect(starter).toHaveLength(36);
});

test("BR-11-D urvalet är detsamma i vilken ordning recepten än kommer, och när fler importeras", () => {
  const { starter } = sampleOf([...pack, ...imports(1)]);
  expect(starter).toHaveLength(40);
  expect(idsOf(sampleOf([...imports(10), ...pack.toReversed()]).starter)).toEqual(idsOf(starter));
  expect(idsOf(sampleOf([...pack, ...imports(12)]).starter)).toEqual(idsOf(starter).slice(0, 38));
});

test("BR-11-D urvalet är blandat ur hela startpaketet", () => {
  const numbers = sampleOf(pack).starter.map(({ id }) => Number(id.slice(-2)));
  expect(numbers).not.toEqual(numbers.toSorted((a, b) => a - b));
  expect(numbers.filter((number) => number > 35).length).toBeGreaterThan(12);
});

test("BR-11-D egna recept är inte med", () => {
  expect(sampleOf([recipe("eget", { householdId: "a" })])).toEqual({ imported: [], starter: [] });
});

test("BR-11-D ett granskat recept ur startpaketet är kvar även när fler importeras", () => {
  const last = sampleOf(pack).starter.at(-1)?.id;
  const checked = pack.map((one) => (one.id === last ? { ...one, check: { total: 5, unsure: 0, wrong: ["1 dl ris"] } } : one));
  const { starter } = sampleOf([...checked, ...imports(12)]);
  expect(starter).toHaveLength(39);
  expect(starter.at(-1)?.id).toBe(last);
});
