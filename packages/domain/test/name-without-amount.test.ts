import { expect, test } from "vitest";
import { nameWithoutAmount } from "../src/index.ts";

test.each([
  ["kokt ris", "kokt ris"],
  ["Naanbröd", "naanbröd"],
  ["färsk koriander", "färsk koriander"],
  ["smör eller margarin", "smör eller margarin"],
  ["salt och peppar", "salt och peppar"],
])("BR-11-D när bara mängden saknas är varan klar: %s", (row, name) => {
  expect(nameWithoutAmount(row)).toBe(name);
});

test.each(["2 dl ris", "en rejäl näve bladpersilja", "jord/hasselnötter", ""])("BR-11-D gissar inte varan i %s", (row) => {
  expect(nameWithoutAmount(row)).toBeUndefined();
});
