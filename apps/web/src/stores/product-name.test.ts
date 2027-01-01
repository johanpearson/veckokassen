import { expect, test } from "vitest";
import { shoppingTexts } from "../shopping/shopping.texts";
import { productName } from "./product-name";
import { waresTexts } from "./wares.texts";

test.each([
  ["märket sist i namnet", { name: "Morötter Exempelmärke", brand: "Exempelmärke" }, "Morötter Exempelmärke"],
  ["andra stora och små bokstäver", { name: "EXEMPELMÄRKE Morötter", brand: "Exempelmärke" }, "EXEMPELMÄRKE Morötter"],
  ["ett märke med flera ord och tecken", { name: "Glass Bond & Son 1l", brand: "Bond & Son" }, "Glass Bond & Son 1l"],
  ["ett märke som inte finns i namnet", { name: "Morötter", brand: "Exempelmärke" }, "Morötter, Exempelmärke"],
  ["en del av ett annat ord", { name: "Solrosfrön", brand: "Sol" }, "Solrosfrön, Sol"],
  ["bara ett av märkets ord", { name: "Bond Glass", brand: "Bond & Son" }, "Bond Glass, Bond & Son"],
  ["inget märke", { name: "Morötter", brand: null }, "Morötter"],
])("BR-6-B märket skrivs bara när namnet inte har det: %s", (_name, product, expected) => {
  expect(productName(product)).toBe(expected);
});

test("BR-6-B mängden står kvar efter namnet där man väljer rätt produkt och på Hem", () => {
  expect(waresTexts.hit({ name: "Morötter Exempelmärke", brand: "Exempelmärke", amount: 500, unit: "g" })).toBe("Morötter Exempelmärke, 500 g");
});

test("BR-6-B listan skriver märket en gång, före det som priset kräver", () => {
  const offer = { kind: "offer", packs: 1, kronor: 20, used: 20, pack: { amount: 1, unit: "kg" }, product: { name: "Morötter Exempelmärke", brand: "Exempelmärke" }, terms: { count: 1, needsCard: true }, saved: 5 } as const;
  expect(shoppingTexts.offer(offer)).toBe("Morötter Exempelmärke. Kräver kort.");
});
