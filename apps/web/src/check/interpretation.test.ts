import { expect, test } from "vitest";
import { interpretationOf } from "./interpretation";

test.each([
  ["2 dl grädde", { quantity: "2 dl", item: "grädde", notes: [] }],
  ["3 klyftor vitlök, hackade", { quantity: "3 klyftor", item: "vitlök", notes: [] }],
  ["salt och peppar", { quantity: "", item: "salt och peppar", notes: [] }],
  ["1 dl nötter, gärna mandel", { quantity: "1 dl", item: "nötter", notes: ["gärna mandel"] }],
])("BR-11-D %s visas som tolken förstår den", (original, expected) => {
  expect(interpretationOf(original)).toEqual(expected);
});

test("BR-11-D en osäker rad har ingen tolkning att granska", () => {
  expect(interpretationOf("en rejäl näve bladpersilja")).toBeUndefined();
});
