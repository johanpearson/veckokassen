import { type ShoppingItem, shoppingList } from "@veckokassen/domain";
import { expect, test } from "vitest";
import { listRows } from "./list-rows";
import { type OwnItem, shownOwn } from "./own-item";
import { ownText } from "./own-ware.texts";
import { shoppingTexts } from "./shopping.texts";

const own = (text: string, place: OwnItem["place"] = null): OwnItem => ({ id: text, text, place, markedOn: place && "2026-12-28" });
const milk = shoppingList([{ item: "mjölk", amount: 1, unit: "l" }]);
const nothing = { toBuy: [], atHome: [] };
const recipes = (isChecked = false, items: readonly ShoppingItem[] = milk) => ({ toBuy: items.map((item) => ({ item, isChecked })), atHome: [] });
const written = ({ toBuy, atHome }: ReturnType<typeof listRows>) => [
  ...toBuy.map((row) => `${row.isChecked ? "x " : ""}${row.item.name} ${shoppingTexts.rowQuantity(row)} (${ownText(row) ?? ""})`),
  ...atHome.map(({ item }) => `home ${item.name}`),
];

test("BR-16-C en vara i ett recept och en egen är en rad, och texten säger om mängden är inräknad", () => {
  expect(written(listRows(recipes(), [own("mjölk")]))).toEqual(["mjölk 1 l (Till recept, och ni har skrivit upp mjölk)"]);
  expect(written(listRows(recipes(), [own("2 mjölk")]))).toEqual(["mjölk 1 l (Till recept, och ni har skrivit upp 2 st)"]);
  expect(written(listRows(recipes(), [own("2 l mjölk")]))).toEqual(["mjölk 3 × 1 l (Till recept och det ni skrev själva)"]);
  expect(written(listRows(recipes(), []))).toEqual(["mjölk 1 l ()"]);
});

test("BR-16-B egna varor ligger i butikens ordning bland receptens, och en okänd vara under Övrigt utan påhittad mängd", () => {
  const { toBuy } = listRows(recipes(), [own("tandkräm"), own("2 kaffe"), own("banan")]);
  expect(toBuy.map(({ item }) => [item.group, item.name])).toEqual([["produce", "bananer"], ["dairy", "mjölk"], ["pantry", "kaffe"], ["other", "tandkräm"]]);
  expect(written({ toBuy, atHome: [] })).toEqual(["bananer  (Egen vara)", "mjölk 1 l ()", "kaffe 2 st (Egen vara)", "tandkräm  (Egen vara)"]);
});

test("BR-16-C är receptets mjölk redan köpt gäller raden bara den egna, och när den är köpt är det en rad igen", () => {
  const { toBuy } = listRows(recipes(true), [own("mjölk")]);
  expect(toBuy).toMatchObject([{ isChecked: false, recipe: undefined, own: [{ id: "mjölk" }] }]);
  expect(written(listRows(recipes(true), [own("mjölk", "basket")]))).toEqual(["x mjölk 1 l (Till recept, och ni har skrivit upp mjölk)"]);
});

test("BR-16-E en egen vara som finns hemma ligger under Har hemma", () => {
  expect(written(listRows(nothing, [own("kaffe", "home")]))).toEqual(["home kaffe"]);
});

test("BR-16-B en avbockad egen vara försvinner nästa dag, och en som är kvar gör det aldrig", () => {
  const items = [own("kaffe"), own("tvål", "basket")];
  expect(shownOwn(items, new Date(2026, 11, 28, 23, 59))).toHaveLength(2);
  expect(shownOwn(items, new Date(2026, 11, 29, 0, 1)).map(({ id }) => id)).toEqual(["kaffe"]);
});
