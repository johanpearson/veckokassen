import { expect, test } from "vitest";
import { draftFor } from "./draft-of";
import { type IngredientDraft, savedRow, whatIsMissing } from "./ingredient-draft";

const draft = (changes: Partial<IngredientDraft>): IngredientDraft => ({
  original: "kycklingfilé", isOpen: true, isSkipped: false, mayLackAmount: false, item: "kycklingfilé", amount: "", unit: "", ...changes,
});

test("BR-11-D en säker rad är klar att spara som den tolkades", () => {
  const sure = draftFor({ confident: true, original: "½ dl olja", item: "olja", amount: 0.5, unit: "dl" });
  expect(sure).toMatchObject({ isOpen: false, amount: "0,5" });
  expect(whatIsMissing(sure)).toBeUndefined();
  expect(savedRow(sure)).toEqual({ original: "½ dl olja", status: "clear", item: "olja", amount: 0.5, unit: "dl" });
});

test("BR-11-D en säker rad utan mängd får sakna den", () => {
  const sure = draftFor({ confident: true, original: "persilja efter smak", item: "persilja", amount: null, unit: null });
  expect(whatIsMissing(sure)).toBeUndefined();
  expect(savedRow(sure)).toEqual({ original: "persilja efter smak", status: "clear", item: "persilja", amount: null, unit: null });
});

test("BR-11-D en osäker rad börjar öppen, med varan ifylld bara när den är klar", () => {
  expect(draftFor({ confident: false, original: "kycklingfilé" })).toEqual(draft({}));
  expect(draftFor({ confident: false, original: "en rejäl näve bladpersilja" })).toEqual(draft({ original: "en rejäl näve bladpersilja", item: "" }));
});

test.each<[string, Partial<IngredientDraft>, ReturnType<typeof whatIsMissing>]>([
  ["utan vara", { item: " ", amount: "2", unit: "st" }, "item"],
  ["utan mängd", {}, "amount"],
  ["med en mängd som inte är ett tal", { amount: "några", unit: "st" }, "badAmount"],
  ["med mängden noll", { amount: "0", unit: "st" }, "badAmount"],
  ["med för stor mängd", { amount: "123456", unit: "g" }, "badAmount"],
  ["utan enhet", { amount: "2" }, "unit"],
  ["med allt", { amount: "2,5", unit: "st" }, undefined],
  ["med punkt i mängden", { amount: " 2.5 ", unit: "st" }, undefined],
  ["med salt utan mängd", { item: "Salt" }, undefined],
  ["med punkt som tusental", { amount: "1.000", unit: "g" }, "badAmount"],
  ["där sidan har en mängd som inte gick att tolka", { original: "50+50 g smör", item: "smör" }, "amount"],
  ["med en hel rad som vara", { item: "2 dl mjölk" }, "amount"],
  ["som hoppas över", { item: "", isSkipped: true }, undefined],
])("BR-11-D en rad %s", (_, changes, missing) => {
  expect(whatIsMissing(draft(changes))).toBe(missing);
});

test("SYN-3-A en överhoppad rad sparas som den stod på sidan", () => {
  expect(savedRow(draft({ isSkipped: true, amount: "2", unit: "st" }))).toEqual({ original: "kycklingfilé", status: "skipped" });
});

test("BR-11-D en enhet utan mängd sparas inte", () => {
  expect(savedRow(draft({ item: " salt ", unit: "tsk" }))).toEqual({ original: "kycklingfilé", status: "clear", item: "salt", amount: null, unit: null });
});

test("BR-11-D en säker rad med en mängd som inte går att spara börjar öppen", () => {
  expect(draftFor({ confident: true, original: "100000 g ris", item: "ris", amount: 100_000, unit: "g" })).toMatchObject({ isOpen: true });
});
