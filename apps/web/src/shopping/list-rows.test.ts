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

test("BR-16-C en egen vara står på en egen rad när mängden inte säkert kan läggas till receptets", () => {
  expect(written(listRows(recipes(), [own("mjölk")]))).toEqual(["mjölk 1 l ()", "mjölk 1 l (Egen vara)"]);
  expect(written(listRows(recipes(), [own("2 mjölk")]))).toEqual(["mjölk 1 l ()", "mjölk 2 × 1 l (Egen vara)"]);
  expect(written(listRows(recipes(), []))).toEqual(["mjölk 1 l ()"]);
});

test("BR-16-C läggs mängden till är det en rad som säger det, och det som inte kan läggas till står för sig", () => {
  expect(written(listRows(recipes(), [own("2 l mjölk")]))).toEqual(["mjölk 3 × 1 l (Till recept och det ni skrev själva)"]);
  expect(written(listRows(recipes(), [own("2 l mjölk"), own("mjölk")]))).toEqual(["mjölk 3 × 1 l (Till recept och det ni skrev själva)", "mjölk 1 l (Egen vara)"]);
  const salt = shoppingList([{ item: "salt", amount: null, unit: null }]);
  expect(written(listRows(recipes(false, salt), [own("salt")]))).toEqual(["salt  (Till recept och det ni skrev själva)"]);
});

test("BR-16-B egna varor ligger i butikens ordning bland receptens, och en okänd vara under Övrigt utan påhittad mängd", () => {
  const { toBuy } = listRows(recipes(), [own("tandkräm"), own("2 kaffe"), own("banan")]);
  expect(toBuy.map(({ item }) => [item.group, item.name])).toEqual([["produce", "bananer"], ["dairy", "mjölk"], ["pantry", "kaffe"], ["other", "tandkräm"]]);
  expect(written({ toBuy, atHome: [] })).toEqual(["bananer  (Egen vara)", "mjölk 1 l ()", "kaffe 2 st (Egen vara)", "tandkräm  (Egen vara)"]);
});

test("BR-16-C är receptets mjölk redan köpt står den egna för sig, tills den också är köpt", () => {
  const { toBuy } = listRows(recipes(true), [own("1 l mjölk")]);
  expect(toBuy.map(({ key, isChecked }) => [key, isChecked])).toEqual([["mjölk", true], ["own mjölk", false]]);
  expect(written(listRows(recipes(true), [own("1 l mjölk", "basket")]))).toEqual(["x mjölk 2 × 1 l (Till recept och det ni skrev själva)"]);
});

test("BR-16-E en egen vara som finns hemma ligger under Har hemma", () => {
  expect(written(listRows(nothing, [own("kaffe", "home")]))).toEqual(["home kaffe"]);
});

test("BR-16-B en avbockad egen vara försvinner nästa dag, och en som är kvar gör det aldrig", () => {
  const items = [own("kaffe"), own("tvål", "basket")];
  expect(shownOwn(items, new Date(2026, 11, 28, 23, 59))).toHaveLength(2);
  expect(shownOwn(items, new Date(2026, 11, 29, 0, 1)).map(({ id }) => id)).toEqual(["kaffe"]);
});

test("BR-7-A det som räknas i hela avrundas uppåt i listan, men inte vikt och mått", () => {
  const shown = (amount: number, unit: "st" | "förpackning" | "g" | "nypa") => written(listRows(recipes(false, shoppingList([{ item: "drakfrukt", amount, unit }])), []));
  expect(shown(3.38, "st")).toEqual(["drakfrukt 4 st ()"]);
  expect(shown(1.35, "förpackning")).toEqual(["drakfrukt 2 förpackningar ()"]);
  expect(shown(0.6, "förpackning")).toEqual(["drakfrukt 1 förpackning ()"]);
  expect(shown(0.1 * 3 * 10, "st")).toEqual(["drakfrukt 3 st ()"]);
  expect(shown(0.6, "nypa")).toEqual(["drakfrukt 0,6 nypa ()"]);
  expect(shown(337.5, "g")).toEqual(["drakfrukt 337,5 g ()"]);
});

test("BR-7-A en halv vara som ni skrev själva avrundas inte", () => {
  expect(written(listRows(nothing, [own("0,5 st drakfrukt")]))).toEqual(["drakfrukt 0,5 st (Egen vara)"]);
});

test("BR-7-A mängden som sparas med en bockad vara är exakt, så att en ändring fortfarande märks", () => {
  const [item] = shoppingList([{ item: "drakfrukt", amount: 3.38, unit: "st" }]);
  expect(item && shoppingTexts.quantity(item)).toBe("3,38 st");
});
