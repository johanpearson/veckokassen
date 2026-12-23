import { expect, test } from "vitest";
import { savedRow, whatIsMissing } from "./ingredient-draft";
import { ownRow } from "./own-row";

test.each(["smör", "Olivolja", "blandfärs"])("BR-12-B raden %s stoppar tills den har en mängd", (written) => {
  const row = ownRow(written);
  expect(row).toMatchObject({ isOpen: true, item: written.toLowerCase() });
  expect(whatIsMissing(row)).toBe("amount");
  expect(whatIsMissing({ ...row, amount: "25", unit: "g" })).toBeUndefined();
});

test.each(["Salt efter smak", "salt", "smör till stekning"])("BR-12-B raden %s får sakna mängd", (written) => {
  expect(ownRow(written)).toMatchObject({ isOpen: false });
});

test("BR-12-B en vanlig rad tolkas och sparas", () => {
  expect(savedRow(ownRow("500 g blandfärs"))).toEqual({ original: "500 g blandfärs", status: "clear", item: "blandfärs", amount: 500, unit: "g" });
});
