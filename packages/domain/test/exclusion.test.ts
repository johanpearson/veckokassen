import { describe, expect, test } from "vitest";
import { allergies, type Allergy, canBeSuggested, type Exclusion, type Exclusions, exclusionOf, type TagRow } from "../src/index.ts";

const clear = (original: string, item = original): TagRow => ({ status: "clear", original, item });
/** Without anything stated by the source. */
const only = (...ingredients: readonly TagRow[]) => ({ ingredients, statedAllergies: [] });
/** Why a recipe with only this row is left out. */
const reasonFor = (row: TagRow, exclusions: Partial<Exclusions>) => exclusionOf(only(row), { allergies: [], dislikes: [], ...exclusions })?.reason;
const peanuts = { allergies: ["jordnötter"] } as const;

test.each<[Allergy, string, Exclusion["reason"] | "chosen"]>([
  ["jordnötter", "jordnötter", "allergy"],
  ["jordnötter", "jordnötssmör", "allergy"],
  ["nötter", "cashewnötter", "allergy"],
  ["nötter", "mandelmjöl", "allergy"],
  ["mjölk", "crème fraîche", "allergy"],
  ["mjölk", "creme fraiche", "allergy"],
  ["mjölk", "riven ost", "allergy"],
  ["ägg", "äggula", "allergy"],
  ["ägg", "majonnäs", "allergy"],
  ["gluten", "vetemjöl", "allergy"],
  ["gluten", "japansk soja", "allergy"],
  ["fisk", "laxfiléer", "allergy"],
  ["fisk", "fisksås", "allergy"],
  ["skaldjur", "räkor", "allergy"],
  ["skaldjur", "blåmusslor", "allergy"],
  ["soja", "fast tofu", "allergy"],
  ["sesam", "tahini", "allergy"],
  ["selleri", "rotselleri", "allergy"],
  ["senap", "dijonsenap", "allergy"],
  ["lupin", "lupinmjöl", "allergy"],
  ["sulfit", "vitt vin", "allergy"],
  ["mjölk", "smör eller margarin", "allergy"],
  ["mjölk", "Smör", "allergy"],
  ["jordnötter", "drakfrukt", "unsure"],
  ["jordnötter", "jordnötsströssel", "unsure"],
  ["jordnötter", "kycklingfond", "unsure"],
  ["jordnötter", "falukorv", "unsure"],
  ["jordnötter", "bröd", "unsure"],
  ["jordnötter", "barbecuesås", "unsure"],
  ["jordnötter", "jord- eller hasselnötter", "unsure"],
  ["jordnötter", "ris eller liknande", "unsure"],
  ["nötter", "hackade nötbitar", "unsure"],
  ["nötter", "rostade kärnor", "unsure"],
  ["nötter", "gurka utan kärnor", "chosen"],
  ["nötter", "halva", "unsure"],
  ["sulfit", "konjak", "unsure"],
  ["sulfit", "torkade tomater", "unsure"],
  ["sulfit", "torkad mango", "unsure"],
  ["sulfit", "torkad timjan", "chosen"],
  ["sulfit", "riven pepparrot", "unsure"],
  ["sulfit", "citronsaft", "unsure"],
  ["sulfit", "lingonsylt", "unsure"],
  ["sulfit", "krabbkött", "unsure"],
  ["sulfit", "senap", "unsure"],
  ["gluten", "rostad gul lök", "unsure"],
  ["gluten", "lök, rostad", "unsure"],
  ["gluten", "klyftpotatis", "unsure"],
  ["gluten", "dashi", "unsure"],
  ["mjölk", "fiskfärs", "unsure"],
  ["mjölk", "marinerad kycklingfilé", "unsure"],
  ["mjölk", "grillad kyckling", "unsure"],
  ["senap", "ättiksgurka", "unsure"],
  ["soja", "bönpasta", "unsure"],
  ["ägg", "färsk spaghetti", "unsure"],
  ["ägg", "riven ost", "unsure"],
  ["selleri", "örtkryddor", "unsure"],
  ["jordnötter", "nötfärs", "chosen"],
  ["nötter", "nötfärs", "chosen"],
  ["nötter", "muskotnöt", "chosen"],
  ["mjölk", "kokosmjölk", "chosen"],
  ["ägg", "äggplanta", "chosen"],
  ["gluten", "majsmjöl", "chosen"],
  ["fisk", "kycklingfilé", "chosen"],
  ["selleri", "persilja", "chosen"],
  ["jordnötter", "vetemjöl", "chosen"],
  ["jordnötter", "grytbitar av nöt", "chosen"],
  ["nötter", "djupfryst torsk", "chosen"],
  ["mjölk", "mogen avokado", "chosen"],
  ["mjölk", "mogen ost", "allergy"],
])("SYN-3-A med allergi mot %s blir ett recept med %s: %s", (allergy, item, expected) => {
  expect(reasonFor(clear(`1 dl ${item}`, item), { allergies: [allergy] }) ?? "chosen").toBe(expected);
});

test.each([
  ["champinjon", "färska champinjoner", "dislike"],
  ["Champinjoner", "champinjon", "dislike"],
  ["morot", "morötter", "dislike"],
  ["paprika", "röda paprikor", "dislike"],
  ["räkor", "räka", "dislike"],
  ["oliven", "svarta oliver", "dislike"],
  ["dadel", "dadlar", "dislike"],
  ["äpple", "äpplen", "dislike"],
  ["rödlök", "röda lökar", "dislike"],
  ["röd lök", "rödlök", "dislike"],
  ["gul lök", "gula lökar", "dislike"],
  ["avokado", "avokador", "dislike"],
  ["creme fraiche", "crème fraîche", "dislike"],
  ["valnöt", "valnötter", "dislike"],
  ["lax", "laxfilé", "dislike"],
  ["kyckling", "kycklinglårfiléer", "dislike"],
  ["vitlök", "vitlöksklyftor", "dislike"],
  ["lamm", "lammfärs", "dislike"],
  ["nötter", "nötfärs", "chosen"],
  ["ris", "lingon", "chosen"],
  ["lök", "vitlök", "chosen"],
  ["öl", "vetemjöl", "chosen"],
  ["oliver", "olivolja", "chosen"],
  ["gul lök", "gul paprika", "chosen"],
  ["vin", "vinäger", "chosen"],
  ["oliver", "drakfrukt", "chosen"],
])("SYN-3-A med ogillat %s blir ett recept med %s: %s", (dislike, item, expected) => {
  expect(reasonFor(clear(`2 ${item}`, item), { dislikes: [dislike] }) ?? "chosen").toBe(expected);
});

describe("SYN-3-A kontrollen läser", () => {
  test("originalraden", () => {
    expect(reasonFor(clear("3 dl ris, gärna med jordnötter", "ris"), peanuts)).toBe("allergy");
    expect(reasonFor(clear("1 påse drakmix", "ris"), peanuts)).toBe("unsure");
    expect(reasonFor(clear("600 g kycklingfilé (ca 4 st), skuren i bitar", "kycklingfilé"), peanuts)).toBeUndefined();
    expect(reasonFor(clear("3 dl ris, gärna med oliver", "ris"), { dislikes: ["oliv"] })).toBe("dislike");
  });

  test("varan, även när den skiljer sig från originalraden", () => {
    expect(reasonFor(clear("2 dl ris", "jordnötter"), peanuts)).toBe("allergy");
  });

  test("rader som hoppades över", () => {
    expect(reasonFor({ status: "skipped", original: "Jordnötter till servering" }, peanuts)).toBe("allergy");
    expect(reasonFor({ status: "skipped", original: "Drakfrukt till servering" }, peanuts)).toBe("unsure");
    expect(reasonFor({ status: "skipped", original: "Koriander till servering" }, peanuts)).toBeUndefined();
    expect(reasonFor({ status: "skipped", original: "Oliver till servering" }, { dislikes: ["oliv"] })).toBe("dislike");
  });

  test("rader som inte nämner någon vara", () => {
    const reasons = ["Tillbehör", "Topping efter smak", "1 kula", "2 rullar"].map((original) => reasonFor({ status: "skipped", original }, peanuts));
    expect(reasons).toEqual(["unsure", "unsure", "unsure", "unsure"]);
  });

  test("rubriker, som bara döljer receptet när de nämner allergenet", () => {
    const reasons = ["Sås:", "Jordnötssås:"].map((original) => exclusionOf(only({ status: "skipped", original }, clear("2 dl ris", "ris")), { ...peanuts, dislikes: [] })?.reason);
    expect(reasons).toEqual([undefined, "allergy"]);
  });

  test("osäkra rader, som räknas som att ingrediensen finns även när alla ord är kända", () => {
    expect(reasonFor({ status: "unsure", original: "ris" }, peanuts)).toBe("unsure");
    expect(reasonFor({ status: "unsure", original: "lite jordnötter" }, peanuts)).toBe("allergy");
  });
});

test("SYN-3-A svaret säger vilken allergi och vilken rad det gäller, det säkra före det osäkra och allergi före ogillat", () => {
  const rows = [clear("1 drakfrukt", "drakfrukt"), clear("2 msk jordnötssmör", "jordnötssmör")];
  const exclusions = { allergies: ["nötter", "jordnötter"], dislikes: ["drakfrukt"] } as const;
  expect(exclusionOf(only(...rows), exclusions)).toEqual({ reason: "allergy", name: "jordnötter", original: "2 msk jordnötssmör" });
  expect(exclusionOf(only(...rows.slice(0, 1)), exclusions)).toEqual({ reason: "unsure", name: "nötter", original: "1 drakfrukt" });
});

test("SYN-3-A det som källan själv anger utesluter fler recept, men gör aldrig ett recept säkert", () => {
  const reasonWith = (item: string, statedAllergies: readonly Allergy[]) => exclusionOf({ ingredients: [clear(item)], statedAllergies }, { ...peanuts, dislikes: [] });
  expect(reasonWith("ris", ["mjölk", "jordnötter"])).toEqual({ reason: "allergy", name: "jordnötter", original: undefined });
  expect(reasonWith("ris", ["mjölk"])).toBeUndefined();
  expect(reasonWith("jordnötssmör", ["mjölk"])).toMatchObject({ reason: "allergy", original: "jordnötssmör" });
  expect(reasonWith("drakfrukt", [])).toMatchObject({ reason: "unsure" });
});

/** What is in each row, written by hand and not taken from the app's own list. */
const pool: readonly { readonly row: TagRow; readonly has: readonly Allergy[]; readonly wares: readonly string[] }[] = [
  { row: clear("2 dl ris", "ris"), has: [], wares: ["ris"] },
  { row: clear("1 kg potatis", "potatis"), has: [], wares: ["potatis"] },
  { row: clear("2 morötter", "morötter"), has: [], wares: ["morot"] },
  { row: clear("250 g färska champinjoner, skivade", "färska champinjoner"), has: [], wares: ["champinjon"] },
  { row: clear("600 g kycklingfilé", "kycklingfilé"), has: [], wares: ["kycklingfilé"] },
  { row: clear("2 msk jordnötssmör", "jordnötssmör"), has: ["jordnötter"], wares: ["jordnötssmör"] },
  { row: { status: "skipped", original: "Hackade jordnötter till servering" }, has: ["jordnötter"], wares: ["jordnöt"] },
  { row: clear("3 dl ris, gärna med cashewnötter", "ris"), has: ["nötter"], wares: ["ris", "cashewnöt"] },
  { row: clear("50 g smör", "smör"), has: ["mjölk"], wares: ["smör"] },
  { row: clear("2 dl gräddfil", "gräddfil"), has: ["mjölk"], wares: ["gräddfil"] },
  { row: clear("2 äggulor", "äggulor"), has: ["ägg"], wares: ["ägg"] },
  { row: clear("400 g spagetti", "spagetti"), has: ["gluten"], wares: ["spaghetti"] },
  { row: clear("600 g laxfilé", "laxfilé"), has: ["fisk"], wares: ["laxfilé"] },
  { row: clear("200 g räkor", "räkor"), has: ["skaldjur", "sulfit"], wares: ["räka"] },
  { row: clear("2 msk sojasås", "sojasås"), has: ["soja", "gluten"], wares: ["sojasås"] },
  { row: clear("1 msk sesamolja", "sesamolja"), has: ["sesam"], wares: ["sesamolja"] },
  { row: clear("1 rotselleri", "rotselleri"), has: ["selleri"], wares: ["rotselleri"] },
  { row: clear("1 msk dijonsenap", "dijonsenap"), has: ["senap", "sulfit"], wares: ["dijonsenap"] },
  { row: clear("1 dl lupinmjöl", "lupinmjöl"), has: ["lupin"], wares: ["lupinmjöl"] },
  { row: clear("2 dl rött vin", "rött vin"), has: ["sulfit"], wares: ["rött vin"] },
  // May contain anything.
  { row: clear("1 msk kycklingfond", "kycklingfond"), has: allergies, wares: ["kycklingfond"] },
  { row: clear("1 drakfrukt", "drakfrukt"), has: allergies, wares: ["drakfrukt"] },
  { row: clear("1 dl hackade nötbitar", "nötbitar"), has: allergies, wares: ["nötbitar"] },
  { row: clear("1 dl rostade kärnor", "kärnor"), has: allergies, wares: ["kärnor"] },
  { row: { status: "skipped", original: "Tillbehör efter smak" }, has: allergies, wares: [] },
  { row: clear("1 dl torkade tranbär", "tranbär"), has: ["sulfit"], wares: ["tranbär"] },
  { row: { status: "unsure", original: "en rejäl näve ris" }, has: allergies, wares: ["ris"] },
];

test("SYN-3-A, V1 med 1 000 slumpade val går inget utelämnat recept att välja, och alla andra går", () => {
  // The same numbers every time, so that a failure can be repeated.
  let seed = 54;
  const next = () => (seed = (seed * 48271) % 2147483647);
  const someOf = <T>(all: readonly T[], { most }: { most: number }) => Array.from({ length: next() % (most + 1) }, () => all[next() % all.length]).filter((each) => each !== undefined);
  const wares = pool.flatMap((each) => each.wares);
  const counts = { chosen: 0, left: 0 };
  for (let round = 0; round < 1000; round += 1) {
    const exclusions = { allergies: someOf(allergies, { most: 2 }), dislikes: someOf(wares, { most: 2 }) };
    const recipe = [...someOf(pool, { most: 5 }), ...pool.slice(0, 1)];
    const rows = recipe.map(({ row }) => row);
    const isLeftOut = recipe.some((each) => each.has.some((one) => exclusions.allergies.includes(one)) || each.wares.some((one) => exclusions.dislikes.includes(one)));
    const canBeChosen = canBeSuggested(rows) && !exclusionOf(only(...rows), exclusions);
    const hasUnsureRow = rows.some(({ status }) => status === "unsure");
    expect(canBeChosen, JSON.stringify({ exclusions, rows })).toBe(!isLeftOut && !hasUnsureRow);
    counts[canBeChosen ? "chosen" : "left"] += 1;
  }
  expect(Math.min(counts.chosen, counts.left)).toBeGreaterThan(200);
});
