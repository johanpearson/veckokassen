import { expect, test } from "vitest";
import { savedRow, whatIsMissing } from "./ingredient-draft";
import { ownDraft } from "./own-draft";
import { inOwnWords, ownRow } from "./own-row";

test.each([["smör", "smör"], ["Olivolja", "olivolja"], ["blandfärs", "blandfärs"], ["smält smör", "smör"], ["smör och socker", "smör och socker"]])(
  "BR-12-B raden %s stoppar tills den har en mängd",
  (written, item) => {
    const row = ownRow(written);
    expect(row).toMatchObject({ isOpen: true, item });
    expect(whatIsMissing(row)).toBe("amount");
    expect(whatIsMissing({ ...row, amount: "25", unit: "g" })).toBeUndefined();
  },
);

test.each(["Salt efter smak", "salt", "salt och svartpeppar", "smör till stekning"])("BR-12-B raden %s får sakna mängd", (written) => {
  expect(ownRow(written)).toMatchObject({ isOpen: false });
});

test("BR-12-B en annan vara än den som skrevs efter smak behöver en mängd", () => {
  expect(whatIsMissing({ ...ownRow("Salt efter smak"), item: "blandfärs" })).toBe("amount");
});

test("BR-12-B ett sparat recept behöver fortfarande mängder när det ändras", () => {
  const recipe = {
    id: "1", title: "Kaka", minutes: 30, servings: 4, url: null, householdId: "a", receptapiSlug: null, statedAllergies: [], addedAt: "2026-12-01T00:00:00Z", isSaved: true, notes: "", steps: null, tags: null,
    ingredients: [{ status: "clear", original: "25 g smör", item: "smör", amount: 25, unit: "g" } as const],
  };
  const [butter] = ownDraft(recipe).ingredients;
  expect(butter && whatIsMissing(butter)).toBeUndefined();
  expect(butter && whatIsMissing({ ...butter, amount: "" })).toBe("amount");
});

test("BR-12-B en vanlig rad tolkas och sparas", () => {
  expect(savedRow(ownRow("500 g blandfärs"))).toEqual({ original: "500 g blandfärs", status: "clear", item: "blandfärs", amount: 500, unit: "g" });
});

test("BR-12-B en ändrad rad sparas med sin nya text", () => {
  const changes = { item: "kycklingfärs", amount: "600", unit: "g" } as const;
  expect(inOwnWords({ ...ownRow("500 g blandfärs"), ...changes }).original).toBe("600 g kycklingfärs");
  expect(inOwnWords(ownRow("2 stora morötter, rivna")).original).toBe("2 stora morötter, rivna");
});

test("SYN-3-A en kommentar som kan gälla allergi finns kvar när raden ändras", () => {
  const written = "2 dl nötter, gärna jordnötter";
  expect(inOwnWords({ ...ownRow(written), amount: "3" }).original).toBe(written);
});
