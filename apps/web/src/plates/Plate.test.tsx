import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Plate } from "./Plate";

/** How much the last side dish is scaled down. The fillet and two sides give the places right, left and below. */
function scaleBelow(name: string) {
  const ingredients = [{ name: "Lax", grams: 500 }, { name: "Morötter", grams: 400 }, { name, grams: 200 }];
  return renderToStaticMarkup(<Plate title="" ingredients={ingredients} />).match(/translate\(40 66\)(?: scale\(([\d.]+)\))?/)?.[1];
}

test("BR-13-A ett stort tillbehör krymper så att det inte täcker de andra", () => {
  expect(scaleBelow("Ris")).toBe("0.65");
  expect(scaleBelow("Potatis")).toBe("0.65");
  expect(scaleBelow("Lingon")).toBeUndefined();
});

const pieces = (title: string, ...names: string[]) =>
  renderToStaticMarkup(<Plate title={title} ingredients={names.map((name) => ({ name, grams: 300 }))} />).match(/translate\([-\d. ]+\) rotate\([\d.]+\)"><(?:ellipse|rect|path)/g)?.length ?? 0;

test("BR-13-A bitarna i en gryta fyller tallriken, och delar på platsen när de är fler", () => {
  expect(pieces("Gryta", "Potatis")).toBeGreaterThanOrEqual(12);
  expect(pieces("Gryta", "Potatis", "Morötter")).toBeGreaterThanOrEqual(12);
});
