import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const tokens = readFileSync(new URL("tokens.css", import.meta.url), "utf8");

interface Color {
  readonly name: string;
  /** Six digits. */
  readonly hex: string;
}
const colors = (kind: "rim" | "well" | "food"): Color[] => [...tokens.matchAll(new RegExp(`--${kind}-([\\w-]+): #(\\w{6});`, "g"))].map(([, name = "", hex = ""]) => ({ name, hex }));

/** Lightness, green to red and blue to yellow, as in Oklab by Björn Ottosson. */
function oklab({ hex }: Color) {
  const [red = 0, green = 0, blue = 0] = [0, 2, 4].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  return [
    0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short,
    1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short,
    0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short,
  ] as const;
}

/** 0 is the same color, and 1 is black against white. */
function difference(first: Color, second: Color) {
  const other = oklab(second);
  return Math.hypot(...oklab(first).map((value, index) => value - (other[index] ?? 0)));
}

/** The hues that the plates had before. */
const old: readonly Color[] = [
  { name: "wine", hex: "8A1446" },
  { name: "navy", hex: "1F3C5C" },
  { name: "purple", hex: "3B2A63" },
  { name: "yellow", hex: "F2C230" },
];

/** Drawn on top of the food itself, never on the plate. */
const details = new Set(["salmon-line", "cod-line", "rice-grain", "meatball-light", "lentils-light", "lemon-light", "roast-light", "halloumi-crust", "pork-crust", "sausage-skin", "unknown-dark", "beetroot-dark", "mushroom-dark"]);

test("BR-13-A uträkningen skiljer på färger som ögat skiljer på", () => {
  expect(difference({ name: "black", hex: "000000" }, { name: "white", hex: "FFFFFF" })).toBeCloseTo(1, 2);
  // Blueberries on the old plate for salmon.
  expect(difference({ name: "blueberry", hex: "3D4C8F" }, { name: "salmon", hex: "31558C" })).toBeLessThan(0.05);
});

test("BR-13-A tallrikarnas kanter och bottnar är inte vinröda, marinblå, lila eller gula", () => {
  const plates = [...colors("rim"), ...colors("well")];
  expect(plates).toHaveLength(20);
  const tooClose = plates.flatMap((plate) => old.filter((before) => difference(plate, before) < 0.12).map(({ name }) => `${plate.name} ${plate.hex} ${name}`));
  expect(tooClose).toEqual([]);
});

test("BR-13-A varje råvara syns mot varje botten, även i listans storlek", () => {
  const foods = colors("food").filter(({ name }) => !details.has(name));
  expect(foods.length).toBeGreaterThan(40);
  const hidden = colors("well").flatMap((well) => foods.filter((food) => difference(food, well) < 0.11).map(({ name }) => `${name} mot ${well.name}`));
  expect(hidden).toEqual([]);
});

test("BR-13-A, BR-13-C kanten syns mot bottnen och mot sidan och korten, i båda lägena", () => {
  const wells = new Map(colors("well").map((well) => [well.name, well]));
  const surfaces = [...tokens.matchAll(/--color-(bg|milk): #(\w{6});/g)].map(([, name = "", hex = ""]) => ({ name, hex }));
  expect(surfaces).toHaveLength(4);
  const hidden = colors("rim").filter((rim) => [wells.get(rim.name) ?? rim, ...surfaces].some((other) => difference(rim, other) < 0.08));
  expect(hidden).toEqual([]);
});
