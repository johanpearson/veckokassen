import { expect, test } from "vitest";
import { plateFor } from "../src/index.ts";
import { dishFor } from "../src/plate-dish.ts";

const plate = (title: string, ingredients: Record<string, number>) =>
  plateFor({ title, ingredients: Object.entries(ingredients).map(([name, grams]) => ({ name, grams })) });
const forms = (title: string, ingredients: Record<string, number>) => plate(title, ingredients).parts.map(({ form }) => form);

test.each<[string, Record<string, number>, string]>([
  ["Spenatsoppa med ägg", { "Fryst spenat": 500, Ägg: 240, Mjölk: 500 }, "green"],
  ["Tomatsoppa", { "Krossade tomater": 800, Basilika: 20 }, "tomato"],
  ["Kycklinggryta", { Kycklingfilé: 600, "Krossade tomater": 500, Vispgrädde: 200 }, "tomatoCream"],
  ["Butter chicken", { Kycklinglårfilé: 600, Tomatpuré: 30, Matlagningsgrädde: 200 }, "tomatoCream"],
  ["Svampgryta", { Champinjoner: 500, Vispgrädde: 200 }, "cream"],
  ["Kikärtscurry", { Kikärter: 460, "Krossade tomater": 400, Kokosmjölk: 400 }, "curry"],
  ["Högrevschili", { Högrev: 800, Kidneybönor: 400 }, "tomato"],
  ["Kalops", { Högrev: 800, Kalvfond: 45, Vatten: 800 }, "gravy"],
  ["Ärtsoppa", { "Torkade gula ärtor": 500, Vatten: 2000 }, "yellowPea"],
  ["Nudelsoppa med kyckling", { Äggnudlar: 200, Kycklingfilé: 500, Vatten: 1500 }, "broth"],
])("BR-13-A %s får såsens färg", (title, ingredients, sauce) => {
  expect(plate(title, ingredients).sauce).toBe(sauce);
});

test("BR-13-A en rätt utan sås i djup tallrik har ingen såsfärg", () => {
  expect(plate("Ugnslax", { Lax: 600, Potatis: 800, Grädde: 200 }).sauce).toBeUndefined();
  expect(plate("Chilibakad lax", { Lax: 600, Grädde: 200 }).sauce).toBeUndefined();
});

test.each<[string, Record<string, number>, string]>([
  ["Lasagne", { Nötfärs: 500, "Krossade tomater": 800 }, "gratin"],
  ["Kycklinggratäng", { Kycklingfilé: 600 }, "gratin"],
  ["Spenatpaj", { Spenat: 300 }, "pie"],
  ["Pannkakor", { Mjölk: 600, Ägg: 240 }, "pancakes"],
  ["Raggmunk med fläsk", { Potatis: 800, Sidfläsk: 400 }, "pancakes"],
  ["Hemgjord pizza", { Mozzarella: 250 }, "pizza"],
  ["Tacos", { Nötfärs: 500, Tortillabröd: 400 }, "tortilla"],
])("BR-13-A %s ritas som rätten den är", (title, ingredients, base) => {
  expect(plate(title, ingredients).base).toBe(base);
});

test("BR-13-A en tacobowl och en tortillasoppa är inte ett bröd", () => {
  expect(plate("Tacobowl", { Nötfärs: 500, Tortillabröd: 100 }).base).toBeUndefined();
  expect(plate("Tortillasoppa", { Kyckling: 500, Tortillabröd: 100 }).base).toBeUndefined();
});

test("BR-13-A i en gratäng och en paj syns bara det som står i titeln", () => {
  expect(forms("Kycklinggratäng med broccoli", { Kycklingfilé: 600, Broccoli: 300, Morötter: 300 })).toEqual(["chicken", "broccoli"]);
  expect(forms("Lasagne", { Nötfärs: 500, Morötter: 300 })).toEqual([]);
});

test("BR-13-A bitarna i en gryta blandas, med riset för sig", () => {
  expect(plate("Kycklinggryta med ris", { Kycklingfilé: 600, Champinjoner: 250, Ris: 300 }).parts).toEqual([
    { form: "rice", place: "left" },
    { form: "chicken", place: "beside" },
    { form: "mushroom", place: "beside" },
  ]);
});

test("BR-13-A ägget ligger helt på soppan", () => {
  expect(plate("Spenatsoppa med ägg", { "Fryst spenat": 500, Ägg: 240 }).parts).toEqual([
    { form: "spinach", place: "mixed" },
    { form: "egg", place: "centre" },
  ]);
});

test.each(["Zucchini", "Halloumi", "Tonfisk"])("BR-13-A %s i titeln syns på en gratäng", (name) => {
  expect(plate(`${name}gratäng`, { [name]: 300 }).parts).toHaveLength(1);
});

test("BR-13-A i en bowl får varje råvara sin del av skålen", () => {
  const { parts } = plate("Tacobowl", { Nötfärs: 500, Sötpotatis: 500, Avokado: 200, Körsbärstomater: 250, Gräddfil: 200 });
  expect(parts.slice(0, 4).map(({ place }) => place)).toEqual(["ring", "ring", "ring", "ring"]);
  expect(parts.at(-1)).toEqual({ form: "cream", place: "centre" });
});

test.each([
  ["Köttbullar med mos", "meatballs"],
  ["Kalvfärsbiffar", "patties"],
  ["Köttfärslimpa", "patties"],
  ["Kålpudding", "patties"],
  ["Köttfärsröra", "mince"],
])("BR-13-A färsen i %s ritas som %s", (title, form) => {
  expect(forms(title, { Nötfärs: 500 })).toEqual([form]);
});

test("BR-13-A köttfärssås ligger som sås på pastan", () => {
  expect(plate("Spaghetti med köttfärssås", { Spaghetti: 400, Nötfärs: 500, "Krossade tomater": 800 }).parts).toEqual([
    { form: "pasta", place: "centre" },
    { form: "meatSauce", place: "centre" },
  ]);
});

test("BR-13-A potatis blir mos och kikärter falafel när titeln säger det", () => {
  expect(forms("Lax med potatismos", { Lax: 600, Potatis: 800 })).toEqual(["mash", "salmon"]);
  expect(forms("Falafel", { Kikärter: 460 })).toEqual(["meatballs"]);
});

test("BR-13-A i en hamburgare är köttet under brödet", () => {
  expect(forms("Hamburgare", { Hamburgerbröd: 400, Nötfärs: 600, Potatis: 1000 })).toEqual(["potato", "burger"]);
});

test("BR-13-A det som står i titeln syns, även om det är lite av det", () => {
  expect(forms("Köttbullar med lingon", { Blandfärs: 500, Potatis: 1000, Morötter: 300, Mjölk: 600, Lingon: 50 })).toContain("lingonberries");
});

test("BR-13-A en okänd råvara ritas bara när inget annat går att rita", () => {
  expect(forms("Lax", { Lax: 500, Drakfrukt: 300 })).toEqual(["salmon"]);
  expect(forms("Drakfrukt", { Drakfrukt: 300, Vatten: 100 })).toEqual(["unknown"]);
});

test("BR-13-A mjölken i moset gör inte grytan ljus", () => {
  expect(plate("Boeuf bourguignon med potatismos", { Högrev: 1000, Potatis: 1000, Mjölk: 200, "Rött vin": 400 }).sauce).toBe("gravy");
});

test("BR-13-A det som är med i köttfärssåsen ligger inte runt pastan", () => {
  expect(forms("Spaghetti med köttfärssås", { Spaghetti: 400, Nötfärs: 500, Morötter: 200 })).toEqual(["pasta", "meatSauce"]);
});

test("BR-13-A tomatsåsen syns", () => {
  expect(plate("Pasta med tomatsås", { Pasta: 400, "Krossade tomater": 800 })).toMatchObject({ sauce: "tomato", parts: [{ form: "pasta" }] });
  expect(plate("Ägg i tomatsås", { Ägg: 480, "Krossade tomater": 800 }).sauce).toBe("tomato");
});

test("BR-13-A gräddfilen i en gryta ligger bredvid riset", () => {
  expect(plate("Chili con carne", { Ris: 300, Nötfärs: 500, Gräddfil: 200 }).parts.at(-1)).toEqual({ form: "cream", place: "right" });
});

test("BR-13-A det största tillbehöret får mest plats", () => {
  expect(plate("Köttbullar med lingon", { Blandfärs: 500, Potatis: 1000, Lingon: 100 }).parts).toEqual([
    { form: "potato", place: "left" },
    { form: "lingonberries", place: "below" },
    { form: "meatballs", place: "right" },
  ]);
});

test("BR-13-A tallriken får färg av det som har en", () => {
  expect(plate("Quesadillas", { Tortillabröd: 320, Majs: 400, Kidneybönor: 300 }).palette).toBe("beef");
});

test.each([
  ["Stekt fläsk med potatis", "Rimmat fläsk", "bacon"],
  ["Fiskpinnar med mos", "Fiskpinnar", "breaded"],
  ["Schnitzel med pommes", "Schnitzel", "breaded"],
  ["Gravad lax", "Gravad lax", "salmon"],
  ["Varmkorv med mos", "Varmkorv", "sausage"],
  ["Lammgryta", "Lammgrytbitar", "beef"],
  ["Renskav", "Renskav", "beef"],
  ["Blomkålssoppa", "Blomkål", "cauliflower"],
  ["Pommes", "Pommes frites", "potato"],
  ["Linsgryta", "Gröna linser", "lentils"],
  ["Entrecôte", "Entrecôte", "beef"],
  ["Pasta", "Farfalle", "pasta"],
  ["Tomatsallad", "Cocktailtomater", "tomato"],
])("BR-13-A %s ritas med %s", (title, name, form) => {
  expect(forms(title, { [name]: 500 })).toEqual([form]);
});

test.each([
  ["Lasagnesoppa", "wet"],
  ["Ramen", "wet"],
  ["Minestrone", "wet"],
  ["Shakshuka", "wet"],
  ["Kyckling i currysås", "wet"],
  ["Pizzasallad", "bowl"],
  ["Sweet chili-kyckling", "plain"],
  ["Köttfärslimpa med tomatsås", "plain"],
])("BR-13-A %s är av rätt sort", (title, kind) => {
  expect(dishFor(title, []).kind).toBe(kind);
});

test("BR-13-A tacoskal är ett bröd, men inte tortillachips", () => {
  expect(plate("Tacos", { Nötfärs: 500, Tacoskal: 150 }).base).toBe("tortilla");
  expect(plate("Nachos", { Nötfärs: 500, Tortillachips: 150 }).base).toBeUndefined();
});

test("BR-13-A biffar av grönsaker är biffar", () => {
  expect(forms("Morotsbiffar", { Morötter: 500, Ägg: 60 })).toContain("patties");
});

test("BR-13-A flera okända råvaror ritas en gång", () => {
  expect(forms("Bowl", { Drakfrukt: 300, Kronärtskocka: 300 })).toEqual(["unknown"]);
});

test("BR-13-A en okänd råvara ritas när det annars bara finns en garnering", () => {
  expect(forms("Något gott", { Drakfrukt: 400, Persilja: 20 })).toEqual(["unknown", "herb"]);
});
