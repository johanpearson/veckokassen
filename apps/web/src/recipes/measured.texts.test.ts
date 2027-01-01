import type { Unit } from "@veckokassen/domain";
import { expect, test } from "vitest";
import { measuredText } from "./measured.texts";

test.each<[number, Unit, string]>([
  [0.6, "msk", "ca ½ msk"],
  [1.2, "klyfta", "ca 1 klyfta"],
  [1.3, "klyfta", "ca 1½ klyftor"],
  [0.1, "tsk", "ca ¼ tsk"],
  [0.1, "st", "ca ½ st"],
  [2.7, "dl", "ca 2¾ dl"],
  [1.9, "dl", "ca 2 dl"],
  // Nothing to round.
  [0.5, "msk", "½ msk"],
  [1.25, "dl", "1¼ dl"],
  [3, "klyfta", "3 klyftor"],
  // As the sum of thirds.
  [0.1 + 0.2 + 0.2, "dl", "½ dl"],
])("BR-3-A %s %s går att mäta upp: %s", (amount, unit, text) => {
  expect(measuredText({ amount, unit })).toBe(text);
});

test("BR-3-A övriga enheter visas som förut, och en rad utan mängd är tom", () => {
  expect(measuredText({ amount: 312.5, unit: "g" })).toBe("312,5 g");
  expect(measuredText({ amount: 1.1, unit: "förpackning" })).toBe("1,1 förpackningar");
  expect(measuredText({ amount: null, unit: null })).toBe("");
});
