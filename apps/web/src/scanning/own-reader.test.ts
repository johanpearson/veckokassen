import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { ZXING_WASM_SHA256 } from "barcode-detector/ponyfill";
import { expect, test } from "vitest";

test("BR-17-D filen som läser streckkoder är av samma version som koden som använder den", () => {
  const file = readFileSync(createRequire(import.meta.url).resolve("zxing-wasm/reader/zxing_reader.wasm"));
  expect(createHash("sha256").update(file).digest("hex")).toBe(ZXING_WASM_SHA256);
});
