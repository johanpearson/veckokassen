import type { Allergy } from "@veckokassen/domain";

// The answers are described in https://receptapi.se/openapi.json.

export interface OnlineRecipe {
  /** ReceptAPI's own name for it. */
  readonly slug: string;
  readonly title: string;
  /** The recipe's own source, not ReceptAPI. */
  readonly url: string;
  readonly minutes: number;
  readonly servings: number;
  /** Not checked by anyone, so they never show that a recipe is safe. */
  readonly allergens: readonly Allergy[];
  /** Exactly as they came, since ReceptAPI does not allow us to remove its marking. */
  readonly rows: readonly string[];
}

const allergyFor: Readonly<Record<string, Allergy>> = {
  gluten: "gluten", kraftdjur: "skaldjur", blotdjur: "skaldjur", agg: "ägg", fisk: "fisk", jordnotter: "jordnötter", soja: "soja", mjolk: "mjölk", notter: "nötter",
  selleri: "selleri", senap: "senap", sesam: "sesam", svaveldioxid: "sulfit", lupin: "lupin",
};

/** Among the main courses there are sweets too. Missing a dinner that sounds like one does no harm. */
const sweet = /godis|konfekt|kola|cupcake|muffin|tårta|\btart|dessert|efterr|småkak|smakak|glass(?!er)|smoothie/iu;

/** Pancakes with something sweet are a dinner only when there is something hearty too. */
const pancakes = {
  dish: /pannkak|pancake|plättar|cr[eê]pe/iu,
  sweet: /bär|jordgubb|hallon|hjortron|banan|äppel|äpple|sylt(?!ad)|choklad|nutella|sirap|kanel/iu,
  hearty: /fläsk|bacon|skinka|korv|kyckling|potatis/iu,
};
const isSweetPancakes = (title: string) => pancakes.dish.test(title) && pancakes.sweet.test(title) && !pancakes.hearty.test(title);

// The same limits as in the table recipes.
const maxMinutes = 99_999;
const maxServings = 999;

/** The slugs of those that can be a dinner and say how long they take. */
export const readList = (answer: unknown): readonly string[] => list(record(answer).data).flatMap((found) => unlessOdd(() => readDinner(found)) ?? []);

function readDinner(found: unknown): readonly string[] {
  const { slug, title, total_minutes, servings, tags } = record(found);
  count(total_minutes, maxMinutes);
  count(servings, maxServings);
  const name = text(title);
  return sweet.test([name, ...list(tags)].join(" ")) || isSweetPancakes(name) ? [] : [text(slug)];
}

interface Page {
  readonly offset: number;
  readonly limit: number;
}

/** Throws when anything is odd or missing, since a recipe that we do not see here would stay although it has been removed. */
export function readRemoved(answer: unknown, { offset, limit }: Page) {
  const { data, meta } = record(answer);
  const slugs = list(data).map((removed) => text(record(removed).slug));
  const { total = 0 } = Object(meta);
  if (!isWhole(total)) throw new TypeError("not a count");
  return { slugs, isLast: slugs.length < limit && offset + slugs.length >= total };
}

/** undefined when something is missing, and for an allergen that we do not know, since it must not pass unseen. */
export const readOnlineRecipe = (answer: unknown): OnlineRecipe | undefined => unlessOdd(() => readWhole(answer));

function readWhole(answer: unknown): OnlineRecipe {
  const { slug, title, source, total_minutes, servings, allergens, ingredients } = record(record(answer).data);
  const rows = list(ingredients).map(record).toSorted((a, b) => place(a) - place(b));
  return {
    slug: text(slug),
    title: text(title),
    url: link(record(source).url),
    minutes: count(total_minutes, maxMinutes),
    servings: count(servings, maxServings),
    allergens: [...new Set(list(allergens).map(allergy))],
    rows: rows.map((row) => text(row.raw_text)),
  };
}

/** The first row has 0. */
function place({ position }: Readonly<Record<string, unknown>>): number {
  if (!isWhole(position)) throw new TypeError("not a place");
  return position;
}

function allergy(name: unknown): Allergy {
  const found = allergyFor[text(name)];
  if (!found) throw new TypeError("not a known allergen");
  return found;
}

/** The app shows it as a link, and the database takes 2000 characters. */
function link(value: unknown): string {
  const url = text(value);
  if (!url.startsWith("https://") || url.length > 2000) throw new TypeError("not a link");
  return url;
}

// The functions below throw when a value is not what it should be.

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === "object" && value !== null;

function record(value: unknown) {
  if (!isRecord(value)) throw new TypeError("not an object");
  return value;
}

function list(value: unknown): readonly unknown[] {
  if (!Array.isArray(value)) throw new TypeError("not a list");
  return value;
}

function text(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) throw new TypeError("not text");
  return value;
}

const isWhole = (value: unknown): value is number => Number.isInteger(value);

/** At least 1. */
function count(value: unknown, max: number): number {
  if (!isWhole(value)) throw new TypeError("not a count");
  if (value < 1 || value > max) throw new RangeError("not a possible count");
  return value;
}

/** undefined when something in it is not what it should be, so that one odd recipe does not hide the others. */
function unlessOdd<T>(read: () => T): T | undefined {
  try {
    return read();
  } catch {
    return undefined;
  }
}
