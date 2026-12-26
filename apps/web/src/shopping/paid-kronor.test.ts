import { expect, test } from "vitest";
import { paidKronor } from "./paid-kronor";

test.each([
  ["109", 109],
  ["109,90", 109.9],
  ["109.9", 109.9],
  [" 1 000 kr ", 1000],
  ["0,01", 0.01],
])("BR-6-C beloppet %s går att spara", (text, kronor) => {
  expect(paidKronor(text)).toBe(kronor);
});

test.each(["", "0", "0,00", "-5", "1000,01", "10,999", "1e2", "tio", "5 kr 50", "5 50", "10 20,5,1"])("BR-6-C beloppet %j stoppas", (text) => {
  expect(paidKronor(text)).toBeUndefined();
});
