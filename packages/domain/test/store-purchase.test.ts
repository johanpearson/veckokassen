import { expect, test } from "vitest";
import { cheapestFirst, costIn, type ProductPrice, purchaseIn, shoppingList, type StoreWithPrices, type Unit, type WarePrice } from "../src/index.ts";

const itemsOf = (...rows: readonly (readonly [item: string, amount: number | null, unit: Unit | null])[]) => shoppingList(rows.map(([item, amount, unit]) => ({ item, amount, unit })));
/** Made up. Our own estimate is 500 g for 60 kr. */
const butter = (grams: number) => itemsOf(["smör", grams, "g"]);

const nothing: ProductPrice = { amount: 500, unit: "g", price: null, memberPrice: null, multiPrice: null, multiCount: null, memberMultiPrice: null, memberMultiCount: null, offerPrice: null, normalPrice: null, offerLabel: null };
const priceOf = (ware: string, facts: Partial<ProductPrice>): WarePrice => ({ ...nothing, ware, ...facts });
const store = (...prices: readonly WarePrice[]): StoreWithPrices => ({ hasCard: false, prices });
const buy = (packs: number, facts: Partial<ProductPrice>, { hasCard = false } = {}) => {
  const [item] = butter(packs * 500);
  return item && purchaseIn(item, { ...store(priceOf("smör", facts)), hasCard });
};

const campaign = { price: 55, normalPrice: 55, offerPrice: 40, offerLabel: "Veckans vara" };

test("BR-6-B butikens pris används och märks som hämtat", () => {
  expect(buy(2, { price: 55 })).toMatchObject({ packs: 2, kind: "fetched", kronor: 110 });
});

test.each([
  ["kampanjpriset står för sig", campaign],
  ["priset är redan kampanjens", { ...campaign, price: 40 }],
  ["det ordinarie priset saknas", { ...campaign, price: 40, normalPrice: null }],
])("BR-6-B en kampanj används och märks som extrapris: %s", (_name, facts) => {
  expect(buy(3, facts)).toMatchObject({ kind: "offer", kronor: 120 });
});

test("BR-6-C utan pris används det uppskattade", () => {
  expect(buy(1, {})).toMatchObject({ kind: "estimated", kronor: 60 });
  expect(butter(500).map((item) => purchaseIn(item, store()))).toMatchObject([{ kind: "estimated", kronor: 60 }]);
  expect(butter(500).map((item) => purchaseIn(item, store(priceOf("ägg", { price: 1 }))))).toMatchObject([{ kind: "estimated", kronor: 60 }]);
});

test.each([
  ["en mindre förpackning", { amount: 250, unit: "g" }, { packs: 2, pack: { amount: 250, unit: "g" }, kronor: 60 }],
  ["ett annat mått", { amount: 0.5, unit: "kg" }, { packs: 1, kronor: 30 }],
  ["ett mått som vi kan räkna om", { amount: 5, unit: "dl" }, { packs: 1, pack: { amount: 5, unit: "dl" }, kind: "fetched" }],
])("BR-7-A listan räknar med butikens förpackning: %s", (_name, size, expected) => {
  expect(buy(0.9, { ...size, price: 30 })).toMatchObject(expected);
});

test.each([
  ["måttet går inte att räkna om", { amount: 1, unit: "st" }],
  ["måttet är okänt", { amount: 1, unit: "kolli" }],
  ["storleken saknas", { amount: null, unit: null }],
  ["storleken är noll", { amount: 0, unit: "g" }],
  ["priset är noll", { price: 0 }],
])("BR-6-C gissar inte när %s", (_name, facts) => {
  expect(buy(1, { price: 30, ...facts })).toMatchObject({ kind: "estimated", kronor: 60 });
});

test("BR-6-C en vara utan känd mängd har inget pris i någon butik", () => {
  const [salt] = itemsOf(["salt", null, null]);
  expect(salt && purchaseIn(salt, store(priceOf("salt", { price: 5 })))).toBeUndefined();
});

test.each([
  ["kortpriset står för sig", { price: 55, memberPrice: 45 }, 45, "fetched"],
  ["kampanjen kräver kort", { ...campaign, memberPrice: 40 }, 40, "offer"],
  ["bara texten säger det", { ...campaign, offerLabel: "Medlemspris" }, 40, "offer"],
  ["texten säger klubbpris, och priset är kampanjens", { ...campaign, price: 40, offerLabel: "Klubbpris" }, 40, "offer"],
  ["texten säger kort", { ...campaign, price: 40, offerLabel: "Med kort" }, 40, "offer"],
  ["Lidls kort", { ...campaign, price: 40, offerLabel: "Med Lidl Plus" }, 40, "offer"],
  ["City Gross kort", { ...campaign, price: 40, offerLabel: "Priopris" }, 40, "offer"],
  ["Coops kort", { ...campaign, price: 40, offerLabel: "MedMera" }, 40, "offer"],
  ["både priset och kortpriset är kampanjens", { ...campaign, price: 40, memberPrice: 40 }, 40, "offer"],
])("BR-6-D kortpris räknas bara när hushållet har kort: %s", (_name, facts, withCard, kind) => {
  expect(buy(1, facts, { hasCard: true })).toMatchObject({ kronor: withCard, kind });
  expect(buy(1, facts)).toMatchObject({ kind: "fetched", kronor: 55 });
});

const twoFor80 = { price: 55, multiPrice: 40, multiCount: 2, offerPrice: 40, normalPrice: 55, offerLabel: "2 för 80 kr" };
test.each([
  ["en räcker inte", 1, { kind: "fetched", kronor: 55 }],
  ["två räcker", 2, { kind: "offer", kronor: 80 }],
  ["den tredje kostar som vanligt", 3, { kind: "offer", kronor: 135 }],
  ["fyra är två köp", 4, { kind: "offer", kronor: 160 }],
])("BR-6-E flerköp räknas bara när listan ändå behöver så många: %s", (_name, packs, expected) => {
  expect(buy(packs, twoFor80)).toMatchObject({ packs, ...expected });
});

test.each(["2 för 80 kr", "2 för 80", "2 st för 80:-", "2för80", "Köp 2 för 80 kr", "Vid köp av 2", "Minst 2 st", "Ta 2 betala för 1", "2 valfria för 80 kr", "2 pkt för 79,90", "2/80 kr", "2 st 80 kr", "80 kr för 2 st", "Två för 80 kr", "Köp minst två, 500 g"])("BR-6-E bara texten säger att det krävs flera: %s", (offerLabel) => {
  const facts = { ...campaign, price: 40, offerLabel };
  expect(buy(1, facts)).toMatchObject({ kind: "fetched", kronor: 55 });
  expect(buy(2, facts)).toMatchObject({ kind: "offer", kronor: 80 });
  // Nobody knows what the first one costs.
  expect(buy(1, { ...facts, normalPrice: null })).toMatchObject({ kind: "estimated", kronor: 60 });
  expect(buy(3, { ...facts, normalPrice: null })).toMatchObject({ kind: "estimated", kronor: 180 });
});

test.each([
  ["Max 2 köp per hushåll räknar köp", { ...twoFor80, offerLabel: "2 för 80 kr. Max 2 köp per hushåll" }, 6, { kind: "offer", kronor: 4 * 40 + 2 * 55 }],
  ["Max 2 st räknar förpackningar", { ...twoFor80, offerLabel: "2 för 80 kr. Max 2 st/hushåll" }, 4, { kind: "offer", kronor: 2 * 40 + 2 * 55 }],
  ["Max 2 köp när bara antalet står för sig", { ...twoFor80, offerLabel: "Max 2 köp" }, 4, { kind: "offer", kronor: 4 * 40 }],
  ["Max. 1 st", { ...campaign, offerLabel: "Max. 1 st" }, 2, { kind: "offer", kronor: 95 }],
  ["Max antal: 1", { ...campaign, offerLabel: "Max antal: 1" }, 2, { kind: "offer", kronor: 95 }],
  ["Högst ett köp", { ...campaign, offerLabel: "Högst ett köp" }, 2, { kind: "offer", kronor: 95 }],
  ["1 köp per hushåll", { ...campaign, offerLabel: "1 köp per hushåll" }, 2, { kind: "offer", kronor: 95 }],
  ["Max 1 räcker inte till två", { ...twoFor80, offerLabel: "2 för 80 kr. Max 1 st" }, 2, { kind: "fetched", kronor: 110 }],
  ["Max 1 köp utan flerköp", { ...campaign, offerLabel: "Max 1 köp/hushåll" }, 3, { kind: "offer", kronor: 40 + 2 * 55 }],
])("BR-6-E ett erbjudande räknas för högst så många som det gäller: %s", (_name, facts, packs, expected) => {
  expect(buy(packs, facts)).toMatchObject(expected);
});

test.each(["9", "max", "max ", "minst 9", "för "])("BR-6-B en orimligt lång kampanjtext gör inte listan långsam: %s", (part) => {
  // Takes minutes when the time grows with the square of the length.
  expect(buy(1, { ...campaign, offerLabel: part.repeat(200_000) })?.packs).toBe(1);
});

test("BR-6-E antalet kan stå i texten eller för sig, och ett ordinarie pris räcker när priset saknas", () => {
  expect(buy(1, { ...twoFor80, price: 40, offerLabel: null })).toMatchObject({ kind: "fetched", kronor: 55 });
  expect(buy(1, { ...twoFor80, price: null })).toMatchObject({ kind: "fetched", kronor: 55 });
  expect(buy(2, { ...twoFor80, multiCount: null })).toMatchObject({ kind: "offer", kronor: 80 });
  expect(buy(2, { ...twoFor80, multiCount: null, offerLabel: null })).toMatchObject({ kind: "fetched", kronor: 110 });
});

test("BR-6-D, BR-6-E flerköp med kort kräver båda, och annars gäller det näst billigaste", () => {
  const facts = { price: 55, memberPrice: 45, multiPrice: 50, multiCount: 2, memberMultiPrice: 35, memberMultiCount: 3 };
  expect(buy(3, facts, { hasCard: true })).toMatchObject({ kind: "fetched", kronor: 105 });
  expect(buy(4, facts, { hasCard: true })).toMatchObject({ kind: "fetched", kronor: 150 });
  expect(buy(3, facts)).toMatchObject({ kind: "fetched", kronor: 155 });
});

test.each(["Gäller endast online", "2 för 80. Gäller endast på nätet", "Endast e-handel", "Webbpris", "Endast i e-butiken", "Endast hemleverans", "Vid köp för minst 300 kr", "Vid köp på 300 kr", "När du handlar för 500 kr", "Digital kupong", "Aktivera i appen", "Personligt erbjudande", "1+1 gratis", "Köp 2 få 3", "Andra halva priset", "Gäller vecka 52"])("BR-6-B en kampanj som inte säkert gäller i butiken räknas inte: %s", (offerLabel) => {
  expect(buy(2, { ...campaign, offerLabel })).toMatchObject({ kind: "fetched", kronor: 110 });
  expect(buy(2, { ...campaign, price: 40, memberPrice: 40, offerLabel }, { hasCard: true })).toMatchObject({ kind: "fetched", kronor: 110 });
  expect(buy(2, { ...campaign, price: 40, normalPrice: null, offerLabel })).toMatchObject({ kind: "estimated", kronor: 120 });
});

test("BR-6-B av flera produkter för samma vara används den som ger lägst summa för det listan behöver", () => {
  const linked = priceOf("smör", { price: 55 });
  const other = priceOf("smör", { ...campaign, amount: 1000, price: 90, offerPrice: 90, normalPrice: 100 });
  const [little, much] = [...butter(500), ...butter(1000)].map((item) => purchaseIn(item, store(linked, other)));
  expect(little).toMatchObject({ packs: 1, pack: { amount: 500, unit: "g" }, kind: "fetched", kronor: 55 });
  expect(much).toMatchObject({ packs: 1, pack: { amount: 1000, unit: "g" }, kind: "offer", kronor: 90 });
});

test("BR-6-B ett extrapris säger vilken produkt det gäller, och av flera är det den som priset kommer från", () => {
  const linked = { ...priceOf("smör", { ...campaign, offerPrice: 45 }), name: "Smör Normalsaltat", brand: "Exempelmejeriet" };
  const other = { ...priceOf("smör", campaign), name: "Smör Osaltat", brand: null };
  expect(butter(500).map((item) => purchaseIn(item, store(linked, other)))).toMatchObject([{ kronor: 40, product: { name: "Smör Osaltat", brand: null } }]);
  expect(butter(500).map((item) => purchaseIn(item, store(linked)))).toMatchObject([{ kronor: 45, product: { name: "Smör Normalsaltat", brand: "Exempelmejeriet" } }]);
});

test("BR-6-B ett vanligt pris säger ingen produkt, och inte heller en lista från innan appen fick namnen", () => {
  const named = { ...priceOf("smör", { price: 55 }), name: "Smör Normalsaltat", brand: null };
  expect(butter(500).map((item) => purchaseIn(item, store(named)))).toEqual([{ packs: 1, pack: { amount: 500, unit: "g" }, kronor: 55, used: 55, kind: "fetched" }]);
  expect(buy(1, campaign)).toMatchObject({ kind: "offer", product: undefined });
});

test.each([
  ["inget särskilt", 1, campaign, { count: 1, needsCard: false }],
  ["flera köp", 2, twoFor80, { count: 2, needsCard: false }],
  ["flera köp, fast en till kostar som vanligt", 3, twoFor80, { count: 2, needsCard: false }],
  ["kort enligt texten", 1, { ...campaign, offerLabel: "Medlemspris" }, { count: 1, needsCard: true }],
  ["kort", 1, { ...campaign, memberPrice: 40 }, { count: 1, needsCard: true }],
  ["flera köp med kort", 3, { ...campaign, price: 55, memberMultiPrice: 40, memberMultiCount: 3 }, { count: 3, needsCard: true }],
  ["flera köp, när kortpriset är lika lågt", 2, { ...twoFor80, memberPrice: 40, offerLabel: null }, { count: 2, needsCard: false }],
  ["flera köp, och kort för den som blir över", 3, { ...twoFor80, memberPrice: 50 }, { count: 2, needsCard: true }],
])("BR-6-D, BR-6-E ett extrapris säger vad det kräver: %s", (_name, packs, facts, terms) => {
  expect(buy(packs, facts, { hasCard: true })).toMatchObject({ kind: "offer", terms });
});

const list = itemsOf(["smör", 250, "g"], ["mjölk", 1, "l"], ["drakfrukt", 1, "st"]);
test("BR-7-B summan i en butik är summan av raderna, och säger hur många som är uppskattade", () => {
  // Our own estimate for milk is 15 kr.
  expect(costIn(list, store(priceOf("smör", { price: 50 })))).toEqual({ toBuy: 65, used: 40, withoutPrice: 1, estimated: 1, corrected: 0, fetched: 1 });
  expect(costIn(list)).toEqual({ toBuy: 75, used: 45, withoutPrice: 1, estimated: 2, corrected: 0, fetched: 0 });
});

test("BR-6-A butiken där hela listan blir billigast kommer först, och priser från olika butiker blandas aldrig", () => {
  const cheapButter = store(priceOf("smör", { price: 40 }), priceOf("mjölk", { price: 25, amount: 1, unit: "l" }));
  const cheapMilk = store(priceOf("smör", { price: 58 }), priceOf("mjölk", { price: 5, amount: 1, unit: "l" }));
  const empty = store();
  expect(cheapestFirst(list, [empty, cheapButter, cheapMilk]).map((each) => [each.store, each.cost.toBuy])).toEqual([[cheapMilk, 63], [cheapButter, 65], [empty, 75]]);
});

test("BR-6-A när summan är lika kommer butiken med flest hämtade priser först", () => {
  const known = store(priceOf("smör", { price: 60 }));
  expect(cheapestFirst(list, [store(), known]).map((each) => each.store)[0]).toBe(known);
  expect(cheapestFirst(list, [])).toEqual([]);
});

test("BR-6-A skillnaden är osäker när de flesta av en butiks priser är uppskattade", () => {
  const half = store(priceOf("smör", { price: 60 }));
  expect(cheapestFirst(list, [half, store()]).map(({ isUncertain }) => isUncertain)).toEqual([false, true]);
});

/** What the list needs, and what the store sells for 20 kr. */
const inStoreFor20 = (need: readonly [item: string, amount: number, unit: Unit], size: Pick<ProductPrice, "amount" | "unit">) => itemsOf(need).map((item) => purchaseIn(item, store(priceOf(item.name, { ...size, price: 20 }))));

test.each([
  ["sallad", 1, "st", 600],
  ["sallad", 1, "st", 300],
  ["avokado", 2, "st", 400],
  ["citron", 1, "st", 120],
  ["lime", 1, "st", 65],
  ["vitlök", 3, "klyfta", 60],
  ["salladslök", 1, "knippe", 125],
  ["selleri", 1, "st", 450],
  ["persilja", 1, "kruka", 20],
  ["färsk basilika", 1, "kruka", 25],
  ["kidneybönor", 1, "burk", 380],
  ["kikärtor", 1, "burk", 400],
  ["svarta bönor", 1, "burk", 230],
  ["majs", 1, "burk", 340],
  ["tonfisk i vatten", 1, "burk", 120],
  ["hamburgerbröd", 8, "st", 400],
  ["pitabröd", 6, "st", 420],
  ["tortillabröd", 8, "st", 320],
  ["ägg", 6, "st", 600],
] as const)("BR-6-B butikens pris används för %s när butiken anger vikt", (ware, amount, unit, grams) => {
  expect(inStoreFor20([ware, amount, unit], { amount: grams, unit: "g" })).toMatchObject([{ packs: 1, kronor: 20, kind: "fetched" }]);
});

test.each([
  ["två burkar som väger lite mindre än våra är två", ["krossade tomater", 2, "burk"], 390, 2],
  ["en större burk är ändå bara en", ["krossade tomater", 2, "burk"], 600, 2],
  ["ett stort salladshuvud är ett", ["sallad", 2, "st"], 600, 2],
  ["en påse blad är inget helt salladshuvud", ["sallad", 1, "st"], 200, 2],
  ["en stor kyckling är en", ["hel kyckling", 2, "st"], 2300, 2],
  ["en burk utan spad är en", ["kikärtor", 1, "burk"], 220, 1],
  ["en mycket mindre burk är inte en hel", ["krossade tomater", 1, "burk"], 200, 2],
  ["tre i ett paket är tre", ["krossade tomater", 3, "burk"], 1170, 1],
  ["anger receptet vikt räknas vikten exakt", ["krossade tomater", 400, "g"], 390, 2],
  ["och en påse är inte avrundad till hela bitar", ["sötpotatis", 1000, "g"], 1000, 1],
] as const)("BR-7-A förpackningarna räcker till receptet: %s", (_name, need, grams, packs) => {
  expect(inStoreFor20(need, { amount: grams, unit: "g" })).toMatchObject([{ packs }]);
});

test.each([
  ["persilja", 1, "kruka"],
  ["salladslök", 1, "knippe"],
  ["salladslök", 5, "st"],
  ["kidneybönor", 1, "burk"],
] as const)("BR-6-B 1 st i butiken är en hel förpackning av %s", (ware, amount, unit) => {
  expect(inStoreFor20([ware, amount, unit], { amount: 1, unit: "st" })).toMatchObject([{ packs: 1, kronor: 20, kind: "fetched" }]);
});

const unknown = (...needs: readonly (readonly [amount: number, unit: Unit])[]) => itemsOf(...needs.map(([amount, unit]) => ["drakfrukt", amount, unit] as const));
const fruit = (facts: Partial<ProductPrice>) => store(priceOf("drakfrukt", { price: 20, ...facts }));

test.each([
  ["en del av förpackningen", [[300, "g"]], { amount: 500, unit: "g" }, { packs: 1, pack: { amount: 500, unit: "g" }, kronor: 20, used: 12 }],
  ["flera förpackningar", [[1.2, "kg"]], { amount: 500, unit: "g" }, { packs: 3, kronor: 60, used: 48 }],
  ["matskedar och centiliter", [[2, "msk"]], { amount: 25, unit: "cl" }, { packs: 1, kronor: 20 }],
  ["stycken i ett paket", [[6, "st"]], { amount: 4, unit: "st" }, { packs: 2, kronor: 40 }],
  ["en av en", [[1, "st"]], { amount: 1, unit: "st" }, { packs: 1, kronor: 20 }],
  ["hela burkar", [[2, "burk"]], { amount: 1, unit: "burk" }, { packs: 2, kronor: 40 }],
] as const)("BR-6-B en vara som saknas i prislistan får butikens pris när mängderna går att jämföra: %s", (_name, needs, size, purchase) => {
  expect(unknown(...needs).map((item) => purchaseIn(item, fruit(size)))).toMatchObject([{ ...purchase, kind: "fetched" }]);
});

test.each([
  ["stycken mot vikt", [[2, "st"]], { amount: 500, unit: "g" }],
  ["volym mot vikt", [[2, "dl"]], { amount: 500, unit: "g" }],
  ["bara en del går att jämföra", [[300, "g"], [1, "st"]], { amount: 500, unit: "g" }],
  ["butiken anger ingen storlek", [[300, "g"]], { amount: null, unit: null }],
  ["1 st kan vara en hel påse", [[4, "st"]], { amount: 1, unit: "st" }],
  ["hushållet kan inte få priset", [[300, "g"]], { amount: 500, unit: "g", price: null, memberPrice: 10 }],
] as const)("BR-6-C en vara som saknas i prislistan får inget pris när det skulle vara en gissning: %s", (_name, needs, size) => {
  const items = unknown(...needs);
  expect(items.map((item) => purchaseIn(item, fruit(size)))).toEqual([undefined]);
  expect(costIn(items, fruit(size))).toMatchObject({ toBuy: 0, withoutPrice: 1 });
});

test("BR-6-B en kampanj gäller även en vara som saknas i prislistan", () => {
  expect(unknown([500, "g"]).map((item) => purchaseIn(item, fruit(campaign)))).toMatchObject([{ kind: "offer", kronor: 40 }]);
});

test("BR-7-B en vara utan mängd saknar inget pris, men en vara som behöver mer än mängden kan sakna ett", () => {
  expect(costIn(itemsOf(["salt", null, null], ["drakfrukt", null, null]))).toMatchObject({ toBuy: 0, withoutPrice: 0 });
  expect(costIn(itemsOf(["drakfrukt", 1, "st"], ["drakfrukt", null, null]))).toMatchObject({ withoutPrice: 1 });
});

test("BR-6-A en butik ser inte billigare ut för att den saknar ett pris", () => {
  const butter40 = priceOf("smör", { price: 40 });
  const hasAll = store(butter40, priceOf("drakfrukt", { amount: 1, unit: "st", price: 30 }));
  const lacksOne = store(priceOf("smör", { price: 45 }));
  const sums = cheapestFirst(list, [lacksOne, hasAll]);
  expect(sums.map(({ store: { prices }, cost }) => [prices.length, cost.toBuy, cost.withoutPrice])).toEqual([[2, 85, 0], [1, 60, 1]]);
  // When the rest costs the same, the one that says the most comes first.
  expect(cheapestFirst(list, [store(butter40), hasAll])[0]?.store).toBe(hasAll);
});
