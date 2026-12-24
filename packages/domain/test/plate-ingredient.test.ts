import { expect, test } from "vitest";
import { plateFor, type PlateIngredient, plateIngredient, type PlateRow } from "../src/index.ts";

const plate = (ingredients: readonly PlateIngredient[]) => plateFor({ title: "", ingredients });
const row = (item: string, amount: number | null, unit: PlateRow["unit"]): PlateRow => ({ item, amount, unit });

test("BR-13-A ugnslaxen ser ut som i designen när mängderna räknas om till gram", () => {
  const rows = [row("laxfilé", 600, "g"), row("potatis", 8, "st"), row("crème fraiche", 2, "dl"), row("dill", 1, "knippe"), row("citron", 1, "st"), row("gul lök", 1, "st")];
  const inGrams = { laxfilé: 600, potatis: 800, "crème fraiche": 200, dill: 20, citron: 100, "gul lök": 150 };
  expect(plate(rows.map(plateIngredient))).toEqual(plate(Object.entries(inGrams).map(([name, grams]) => ({ name, grams }))));
});

test.each<[PlateRow, number, number]>([
  [row("kikärter", 1, "burk"), 200, 500],
  [row("ris", 3, "dl"), 200, 400],
  [row("ägg", 4, "st"), 180, 300],
  [row("ris", 0.5, "kg"), 500, 500],
  [row("vitlök", 2, "klyfta"), 1, 20],
  [row("persilja", 1, "kruka"), 5, 50],
  [row("lagerblad", 2, "st"), 0, 10],
  [row("kryddnejlikor", 5, "st"), 0, 10],
])("BR-13-A räknar ungefär om %o till gram", (ingredient, least, most) => {
  const { grams } = plateIngredient(ingredient);
  expect(grams).toBeGreaterThanOrEqual(least);
  expect(grams).toBeLessThanOrEqual(most);
});

test("BR-13-A det första av två alternativ ritas", () => {
  expect(plateIngredient(row("torsk eller sej", 600, "g"))).toEqual({ name: "torsk", grams: 600 });
});

test("BR-13-A en vara utan mängd syns bara om den är garnering", () => {
  const rows = [row("laxfilé", 600, "g"), row("dill", null, null), row("salt och peppar", null, null)];
  expect(plate(rows.map(plateIngredient)).parts.map(({ form }) => form)).toEqual(["salmon", "dill"]);
});

test("BR-13-A en okänd vara får den neutrala formen", () => {
  expect(plate([plateIngredient(row("drakfrukt", 2, "st"))])).toMatchObject({ palette: "neutral", parts: [{ form: "unknown" }] });
});
