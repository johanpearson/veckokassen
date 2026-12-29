import { expect, test } from "vitest";
import { isFood } from "../src/index.ts";

test.each(["tandkräm", "blöjor strl 4", "12-pack toapapper", "diskmedel", "kattmat", "stearinljus", "våtservetter", "snus", "soppåsar", "diskmaskinssalt", "bebisolja", "hundfoder"])("BR-20-B %s är inte mat", (name) => expect(isFood(name)).toBe(false));

// Those of an unknown kind can be food, so they are counted.
test.each(["mjölk", "kaffe", "tepåsar", "barnmat", "välling", "godis", "tomat", "smör eller margarin", "xylofon", "te i påsar", "chipspåsar", "citronbalsam", "fläderblommor", "glass eller ljus", "ljus sirap"])("BR-20-B %s räknas som mat", (name) => expect(isFood(name)).toBe(true));
