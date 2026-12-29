import { expect, test } from "vitest";
import { canAddOwn, ownItem, ownWare, purchaseIn, shoppingList, type ShoppingItem, withOwn } from "../src/index.ts";

const recipeItem = (item: string, amount: number | null = null, unit: "l" | "g" | "st" | "dl" | null = null) => {
  const [found] = shoppingList([{ item, amount, unit }]);
  if (!found) throw new Error(item);
  return found;
};
const amounts = ({ quantities }: Pick<ShoppingItem, "quantities">) => quantities.map(({ amount, unit }) => `${amount} ${unit}`).join(" + ");
const read = (text: string) => {
  const { product, quantity } = ownWare(text);
  return [product.name, quantity && `${quantity.amount} ${quantity.unit}`, product.group];
};

test.each([
  ["2 kaffe", ["kaffe", "2 st", "pantry"]],
  [" Kaffe ", ["kaffe", undefined, "pantry"]],
  ["1,5 kg Potatis", ["potatis", "1.5 kg", "produce"]],
  ["500g smör", ["smör", "500 g", "dairy"]],
  ["morot", ["morötter", undefined, "produce"]],
  // As the list writes it.
  ["mjölk 2 l", ["mjölk", "2 l", "dairy"]],
  ["2 påsar blöjor strl 4", ["blöjor strl 4", "2 förpackning", "other"]],
])("BR-16-A, BR-16-B %j läses som mängd, namn och grupp", (text, expected) => expect(read(text)).toEqual(expected));

test.each(["7up", "12-pack toapapper", "blöjor strl 4", "2 st", "3 % mjölk", "is", "bröd och pålägg", "2 små mjölk", "0 kaffe"])("BR-16-B det som är osäkert blir kvar som det skrevs: %s", (text) => {
  const { product, quantity } = ownWare(text);
  expect([quantity ? `${quantity.amount} ` : "", product.name].join("")).toBe(text);
});

test.each([
  ["utan mängd är det en förpackning", ["mjölk"], "1 l"],
  ["antalet är förpackningar när varan inte räknas i stycken", ["2 mjölk"], "2 l"],
  ["antalet är stycken när varan räknas så", ["3 gurkor"], "3 st"],
  ["mängder läggs ihop", ["1 l mjölk", "2 dl mjölk"], "1.2 l"],
  ["samma önskan två gånger är en", ["mjölk", "mjölk"], "1 l"],
  ["en mängd gäller före ingen mängd", ["mjölk", "2 l mjölk"], "2 l"],
  ["okänd vara", ["tandkräm"], "1 st"],
  ["okänd vara med antal", ["2 tandkräm"], "2 st"],
])("BR-16-B en egen vara: %s", (_name, texts, expected) => expect(amounts(ownItem(ownWare(texts[0] ?? "").product, texts.map(ownWare)))).toBe(expected));

test.each([
  { name: "samma mått", item: recipeItem("mjölk", 5, "dl"), text: "1 l mjölk", sum: "1.5 l" },
  { name: "ett mått som går att räkna om", item: recipeItem("potatis", 500, "g"), text: "3 st potatis", sum: "500 g + 3 st" },
  { name: "receptet har ingen mängd", item: recipeItem("tandkräm"), text: "2 tandkräm", sum: "2 st" },
  { name: "ingen av dem har en mängd", item: recipeItem("salt"), text: "salt", sum: "" },
  { name: "antal förpackningar till liter", item: recipeItem("mjölk", 5, "dl"), text: "2 mjölk", sum: undefined },
  { name: "bara receptet har en mängd", item: recipeItem("mjölk", 5, "dl"), text: "mjölk", sum: undefined },
])("BR-16-C mängder läggs bara ihop när det är säkert: $name", ({ item, text, sum }) => {
  const ware = ownWare(text);
  expect(canAddOwn(item, ware) ? amounts(withOwn(item, [ware])) : undefined).toBe(sum);
});

test("BR-16-B utan mängd räcker en av butikens förpackningar, men ett antal av den gissas inte utan får vårt uppskattade pris", () => {
  const store = { hasCard: false, prices: [{ ware: "kaffe", name: "Kaffe", amount: 450, unit: "g", price: 49, memberPrice: null, multiPrice: null, multiCount: null, memberMultiPrice: null, memberMultiCount: null, offerPrice: null, normalPrice: null, offerLabel: null }] };
  const purchaseFor = (text: string) => purchaseIn(ownItem(ownWare(text).product, [ownWare(text)]), store);
  expect(purchaseFor("kaffe")).toMatchObject({ kind: "fetched", kronor: 49 });
  expect(purchaseFor("3 kaffe")).toMatchObject({ kind: "estimated", packs: 3 });
});
