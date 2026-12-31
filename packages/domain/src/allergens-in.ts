import { type Allergy, allergies, mixedWares, plainFoods, waresWith } from "./allergy-wares.ts";
import { cuts } from "./cuts.ts";
import { saysNothingOfContents } from "./says-nothing-of-contents.ts";
import { wordsIn } from "./words-in.ts";

/** What a ware has in it for certain is "allergy", and what it may have is "unsure". */
type Contents = ReadonlyMap<Allergy, "allergy" | "unsure">;

const namesIn = (list: string) =>
  list.split(",").map((name) => ({ name: wordsIn(name).join(" "), reason: name.includes("?") ? ("unsure" as const) : ("allergy" as const) }));

const nothing: Contents = new Map();
const anything: Contents = new Map(allergies.map((allergy) => [allergy, "unsure"]));

const known = new Map<string, Contents>([
  ...namesIn(plainFoods).map(({ name }) => [name, nothing] as const),
  ...namesIn(mixedWares).map(({ name }) => [name, anything] as const),
]);
for (const allergy of allergies) {
  for (const { name, reason } of namesIn(waresWith[allergy])) known.set(name, new Map([...(known.get(name) ?? nothing), [allergy, reason]]));
}
const mostWords = Math.max(...[...known.keys()].map((name) => name.split(" ").length));

// "nötbitar" and "nötskivor" are as likely to be nuts.
const meat = new RegExp(`^(?!nöt(?:bit|skiv))(?:nöt|kalv|ox|lamm|fläsk|ren|älg|vilt|hjort|rådjurs|vildsvins|högrevs|kyckling)${cuts}$`, "u");
const fish = new RegExp(`^(?:lax|torsk|sej|kolja|röding|regnbåge|öring|makrill|strömming|sill|rödspätta|spätta|gös|abborre|hoki|kummel)(?:s?${cuts}){0,2}$`, "u");

type Words = readonly string[];

function contentsOf(ware: Words): Contents | undefined {
  const name = ware.join(" ");
  if (meat.test(name)) return nothing;
  return fish.test(name) ? new Map([["fisk", "allergy"]]) : known.get(name);
}

/** Whether the whole name is a food that the app knows. */
export const isKnownFood = (name: string): boolean => contentsOf(wordsIn(name)) !== undefined;

/** What each ware in a text has in it. A word that the app does not know may have anything in it, and so may a text without a ware, such as "Tillbehör". */
export function contentsIn(words: Words): readonly Contents[] {
  const wares = waresIn(words);
  return words.length > 0 && wares.length === 0 ? [anything] : wares;
}

function waresIn(words: Words): readonly Contents[] {
  if (words.length === 0) return [];
  const { contents, length } = firstWare(words);
  return [...(contents ? [contents] : []), ...waresIn(words.slice(length))];
}

/** The longest name wins, as in "tonfisk i olja". No contents for a word that only says how much or how it is cut. */
function firstWare(words: Words): { readonly contents: Contents | undefined; readonly length: number } {
  for (let length = Math.min(mostWords, words.length); length > 0; length -= 1) {
    const contents = contentsOf(words.slice(0, length));
    if (contents) return { contents, length };
  }
  return { contents: words.slice(0, 1).every(saysNothingOfContents) ? undefined : anything, length: 1 };
}
