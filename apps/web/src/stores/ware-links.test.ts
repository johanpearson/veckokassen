import type { StoreProduct } from "@veckokassen/domain";
import { expect, test } from "vitest";
import { searchesOfPriceList } from "./searches-of-price-list";
import { tabOf } from "./tab-of";
import { toSave } from "./to-save";
import { type Link, linksIn, type StoreWithWares, withChoice } from "./ware-links";

const hit = (id: string, gtin: string | null, name = "Smör"): StoreProduct => ({ id, gtin, name, brand: null, amount: 500, unit: "g", isForSale: true });
const store = (storeId: string, hits: readonly StoreProduct[], reviewed?: StoreProduct | null): StoreWithWares => ({
  chain: "ica",
  storeId,
  name: `ICA ${storeId}`,
  wares: [{ ware: "smör", hits, isReviewed: reviewed !== undefined, product: reviewed ?? null }],
});
const linksOf = (...stores: StoreWithWares[]) => linksIn(stores)[0]?.links ?? [];
const ids = (saved: readonly Link[]) => saved.map(({ store: { storeId } }) => storeId);
const chosen = (links: readonly Link[]) => links.map(({ product }) => product && product.id);

test("BR-6 varorna kommer i samma ordning som prislistan, och en vara samlar alla butiker", () => {
  const wares = (...names: string[]) => names.map((ware) => ({ ware, hits: [], isReviewed: false, product: null }));
  const all = linksIn([{ ...store("1", []), wares: wares("ägg", "potatis") }, { ...store("2", []), wares: wares("potatis") }]);
  expect(all.map(({ ware, links }) => [ware, links.length])).toEqual([["potatis", 2], ["ägg", 1]]);
});

test("BR-6-B varor från recepten som saknas i prislistan går att granska, i bokstavsordning efter resten", () => {
  const wares = ["ägg", "ädelost", "drakfrukt"].map((ware) => ({ ware, hits: [], isReviewed: false, product: null }));
  const all = linksIn([{ ...store("1", []), wares }]);
  expect(all.map(({ ware }) => ware)).toEqual(["ägg", "drakfrukt", "ädelost"]);
  expect(searchesOfPriceList(all)).toBe(1);
});

test("BR-6 bara en säker träff föreslås", () => {
  expect(chosen(linksOf(store("1", [hit("a", null, "Smörgås"), hit("b", null)]), store("2", [hit("c", null, "Smörgås")]), store("3", [])))).toEqual(["b", undefined, undefined]);
});

test("BR-6 samma streckkod föreslås i alla butiker som har den, även med ett annat namn", () => {
  const links = linksOf(store("1", [hit("a", "0123")]), store("2", [hit("b", "0999"), hit("c", "0123", "Normalsaltat")]));
  expect(chosen(links)).toEqual(["a", "c"]);
});

test("BR-6 det som ni redan har godkänt i en butik går före den säkra träffen", () => {
  const known = hit("b", "0999", "Bregott");
  expect(chosen(linksOf(store("1", [hit("a", "0123"), hit("c", "0999")]), store("2", [known], known)))).toEqual(["c", "b"]);
});

test("BR-6 en granskad vara ändras inte av ett förslag", () => {
  expect(chosen(linksOf(store("1", [hit("a", "0123")], null), store("2", [hit("a", "0123")])))).toEqual([null, "a"]);
});

test("BR-6 ett val följer med till butiker som har samma streckkod, men inte till dem där något annat är valt", () => {
  const [first, other] = [hit("a", "0123"), hit("b", "0999", "Bregott")];
  const links = linksOf(store("1", [first, other]), store("2", [first, other]), store("3", [hit("x", null), other]), store("4", [hit("y", null, "Smörgås"), other]), store("5", [other], null));
  expect(chosen(withChoice(links, 0, other))).toEqual(["b", "b", "x", "b", null]);
  expect(chosen(withChoice(links, 0, null))).toEqual([null, "a", "x", undefined, null]);
});

test("BR-6 varan ligger under Att granska så länge ett förslag väntar", () => {
  const known = hit("a", null);
  expect(tabOf(linksOf(store("1", [known]), store("2", [known], known)))).toBe("review");
  expect(tabOf(linksOf(store("1", [hit("a", null, "Smörgås")]), store("2", [known], known)))).toBe("unlinked");
  expect(tabOf(linksOf(store("1", [])))).toBe("unlinked");
  // Nothing to choose from in the first store.
  expect(tabOf(linksOf(store("1", []), store("2", [known], known)))).toBe("done");
  expect(tabOf(linksOf(store("1", [known], null)))).toBe("done");
});

test("BR-6 samma streckkod föreslås inte där varan saknar pris eller mängd", () => {
  const without = { ...hit("b", "0123", "Normalsaltat"), isForSale: false };
  expect(chosen(linksOf(store("1", [hit("a", "0123")]), store("2", [without]), store("3", [{ ...without, isForSale: true, amount: null }])))).toEqual(["a", undefined, undefined]);
});

test("BR-6 bara det som är beslutat sparas, så att någon annans koppling inte skrivs över", () => {
  const [known, other] = [hit("a", null), hit("b", null, "Bregott")];
  const links = linksOf(store("1", [known, other], known), store("2", [hit("c", null, "Smörgås")]), store("3", [known]));
  expect(ids(toSave(links, links))).toEqual(["3"]);
  expect(ids(toSave(links, withChoice(links, 0, other)))).toEqual(["1", "3"]);
  expect(ids(toSave(links, withChoice(links, 1, null)))).toEqual(["2", "3"]);
});

/** Linked by the app. */
const automatic = (storeId: string, product: StoreProduct, ...others: StoreProduct[]): StoreWithWares => ({ ...store(storeId, []), wares: [{ ware: "smör", hits: [product, ...others], isReviewed: false, product }] });

test("BR-6-F det som appen har kopplat visas som det är och behöver inte granskas", () => {
  const links = linksOf(automatic("1", hit("a", null)), store("2", [hit("b", null)], hit("b", null)));
  expect(links.map(({ isAutomatic }) => isAutomatic)).toEqual([true, false]);
  expect(tabOf(links)).toBe("done");
  // Something else still waits for the household.
  expect(tabOf(linksOf(automatic("1", hit("a", null)), store("2", [hit("b", null)])))).toBe("review");
  expect(tabOf(linksOf(automatic("1", hit("a", null)), store("2", [hit("b", null, "Smörgås")])))).toBe("unlinked");
});

test("BR-6-F ett förslag är inte kopplat av appen", () => {
  expect(linksOf(store("1", [hit("a", null)]))[0]?.isAutomatic).toBe(false);
});

test("BR-6-F det som hushållet har godkänt i en annan butik byter inte ut det som appen har kopplat, eftersom det är det som får pris", () => {
  const known = hit("b", "0999", "Bregott");
  expect(chosen(linksOf(automatic("1", hit("a", "0123"), known), store("2", [known], known)))).toEqual(["a", "b"]);
});

test("BR-6 ett förslag följer det som hushållet har godkänt före det som appen har kopplat", () => {
  const [known, other] = [hit("a", "0999", "Bregott"), hit("b", "0123")];
  expect(chosen(linksOf(automatic("1", other), store("2", [known], known), store("3", [other, known])))).toEqual(["b", "a", "a"]);
});

test("BR-6-F det som appen har kopplat blir inte hushållets svar förrän någon ändrar det", () => {
  const [known, other] = [hit("a", null), hit("b", null, "Bregott")];
  const links = linksOf(automatic("1", known, other), automatic("2", known, other), store("3", [known]));
  expect(ids(toSave(links, links))).toEqual(["3"]);
  expect(ids(toSave(links, withChoice(links, 0, null)))).toEqual(["1", "3"]);
});
