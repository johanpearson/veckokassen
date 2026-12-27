import { expect, test } from "vitest";
import { readBarcode } from "../src/index.ts";

test("BR-17-A samma vara har samma kod hur den än är skriven", () => {
  expect(readBarcode("7310000000017")).toEqual({ kind: "product", code: "7310000000017" });
  expect(readBarcode("73100000")).toEqual({ kind: "product", code: "73100000" });
  for (const same of ["012345678905", "0012345678905"]) expect(readBarcode(same)).toEqual({ kind: "product", code: "12345678905" });
});

test("BR-17-B koder som butiken skapar själv, till exempel för lösvikt, är ingen vara", () => {
  // 13 digits beginning with 2, 02 or 04, the same as 12 digits, and 8 digits beginning with 0 or 2.
  for (const own of ["2312345012345", "2012345678903", "0212345678900", "0412345678908", "212345678900", "20123451", "01234565"]) expect(readBarcode(own)).toEqual({ kind: "storesOwn" });
});

test("BR-17-B det som inte är en varas streckkod läses inte", () => {
  for (const other of ["", "https://exempel.se", "12345", "07310000000017", "0000000000000"]) expect(readBarcode(other)).toBeUndefined();
});
