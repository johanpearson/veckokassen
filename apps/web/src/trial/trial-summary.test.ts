import { expect, test } from "vitest";
import { type ChainTrial, matchesIn } from "./matches";
import { summaryOf } from "./trial-summary";
import type { Prices, Product } from "./try-primat";

const plain: Prices = { regular: 15, member: null, multi: null, memberMulti: null, effective: 15, offer: null };
const product = (name: string, changes: Partial<Product> = {}): Product => ({ name, brand: "Hemligt märke", amount: 1, unit: "kg", isByWeight: false, isAvailable: true, hasBarcode: true, prices: plain, ...changes });
const matchOf = (ware: string, ...products: Product[]) => matchesIn({ found: [{ ware, products }] })[0];

test("BR-6-B en vara är säker bara när alla ord står för sig i namnet", () => {
  expect(matchOf("gul lök", product("Rödlök"), product("Lök Gul Klass 1"))?.product?.name).toBe("Lök Gul Klass 1");
  expect(matchOf("kycklingfilé", product("KYCKLINGFILE Färsk"))?.product).toBeDefined();
  expect(matchOf("potatis", product("Potatisgratäng"))).toEqual({ ware: "potatis", hits: ["Potatisgratäng"], product: undefined });
  expect(matchOf("potatis")).toEqual({ ware: "potatis", hits: [], product: undefined });
});

test("BR-6-B utan mängd, enhet eller pris, eller när varan är slut, är den osäker", () => {
  for (const changes of [{ amount: null }, { unit: null }, { isAvailable: false }, { prices: { ...plain, effective: null } }]) expect(matchOf("potatis", product("Potatis", changes))?.product).toBeUndefined();
});

const campaign: Prices = {
  regular: 40,
  member: 30,
  multi: { price: 25, quantity: 2 },
  memberMulti: { price: 20, quantity: 3 },
  effective: 20,
  offer: { price: 20, normal: 45, label: "3 för 60 kr Hemligt smör", hasEnd: true },
};
const trials: ChainTrial[] = [
  {
    chain: "ica",
    store: { name: "Hemlig butik", isWhole: true },
    isUsedUp: false,
    found: [
      { ware: "gul lök", products: [product("Lök Gul"), product("Lök Röd", { unit: "g", hasBarcode: false, isByWeight: true })] },
      { ware: "smör", products: [product("Smör", { prices: campaign })] },
      { ware: "gurka", products: [product("Inlagd gurkmix", { prices: { ...plain, regular: null, offer: { price: 15, normal: null, label: null, hasEnd: false } } })] },
      { ware: "ägg", products: [] },
    ],
    usage: { rowsPerDay: 2000, rowsToday: 4, expires: null },
    calls: 6,
    stopped: null,
  },
  { chain: "citygross", store: null, isUsedUp: false, found: [], usage: null, calls: 1, stopped: null },
  { chain: "lidl", store: { name: "Lidl", isWhole: false }, isUsedUp: false, found: [], usage: null, calls: 2, stopped: { status: 429 } },
];

test("BR-6-B sammanfattningen räknar varor och fält, utan priser, varunamn eller butiker", () => {
  const lines = summaryOf(trials, new Set(["ica smör"]));
  expect(lines).toEqual([
    "ICA (hela sortimentet): 1 säkra, 1 osäkra, 1 finns inte, 1 fel. 6 anrop",
    "City Gross: ingen butik",
    "Lidl (mest erbjudanden): 0 säkra, 0 osäkra, 0 finns inte, 0 fel. 2 anrop",
    "Lidl: stoppat med svar 429",
    "Rader: provet hämtade 4, Primat räknar 4 av 2000 i dag. Nyckeln gäller tills vidare",
    "Så många rader har: pris 3, kortpris 1, flerköp 1, flerköp med kort 1, kampanj 2, ordinarie pris vid kampanj 1, slutdatum för kampanj 1, bara kampanjpris 1, lägsta pris som kräver kort eller flera 1, streckkod 3, viktpris 1",
    "Enheter: kg 3, g 1",
    "Kampanjtexter: # för # kr * * 1",
  ]);
  expect(lines.join()).not.toMatch(/hemlig/i);
});

test("BR-6-B en nyckel som slutar gälla syns, och ett tomt prov ger inga tomma rader", () => {
  const provisional: ChainTrial = { chain: "ica", store: { name: "Hemlig butik", isWhole: true }, isUsedUp: false, found: [], usage: { rowsPerDay: 2000, rowsToday: 340, expires: "2026-12-31T10:00:00Z" }, calls: 6, stopped: null };
  expect(summaryOf([provisional], new Set())).toEqual([
    "ICA (hela sortimentet): 0 säkra, 0 osäkra, 0 finns inte, 0 fel. 6 anrop",
    "City Gross: inte provad",
    "Lidl: inte provad",
    "Rader: provet hämtade 0, Primat räknar 340 av 2000 i dag. Nyckeln slutar gälla 2026-12-31",
  ]);
});

test("BR-6-B en butik som inte söktes för att dagens gräns är nådd står med", () => {
  expect(summaryOf([{ chain: "ica", store: { name: "Butik", isWhole: true }, isUsedUp: true, found: [], usage: null, calls: 2, stopped: null }], new Set())).toContain("ICA: inga sökningar, eftersom dagens gräns för provet är nådd");
});
