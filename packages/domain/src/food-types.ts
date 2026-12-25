import { notInName } from "./ingredient-words.ts";
import { nameWithoutAmount } from "./name-without-amount.ts";
import { type Contents, contentsOf, isDetail } from "./ware-contents.ts";

/** "annat" is meat of another kind, such as lamb. */
export const foodTypes = ["fisk", "vego", "kyckling", "nöt", "fläsk", "annat"] as const;
export type FoodType = (typeof foodTypes)[number];

/** An ingredient row as the database has it. */
export type TagRow = { readonly status: "clear"; readonly original: string; readonly item: string } | { readonly status: "skipped" | "unsure"; readonly original: string };

/** Alternatives such as "nötfärs eller blandfärs" say nothing for certain, unless they are of the same kind. */
function oneOf(names: readonly string[]): Contents {
  const contents = names.map((name) => contentsOf({ name }));
  const [first = "unknown", ...others] = contents;
  if (others.every((other) => String(other) === String(first))) return first;
  return contents.every((each) => each === "plain" || each === "stock") ? "stock" : "unknown";
}

const contentsOfItem = ({ item }: { readonly item: string }): readonly Contents[] => item.toLowerCase().split(" och ").map((part) => oneOf(part.split(" eller ")));

/** Words about how a ware is used, or where the pepper comes from. */
const usage = new Set(["servering", "garnering", "dekoration", "stekning", "smak", "topping", "tillbehör", "kvarn"]);

/** A skipped row was never read as a ware, so every word that could be one must be known. "kan bytas mot lax" does not mean that there is salmon. */
function contentsOfSkipped({ original }: TagRow): readonly Contents[] {
  const item = nameWithoutAmount(original);
  const whole = item ? contentsOfItem({ item }) : ["unknown" as const];
  if (!whole.includes("unknown")) return whole;
  const words: readonly string[] = original.toLowerCase().match(/\p{L}+/gu) ?? [];
  const wares = words.filter((word) => !notInName.has(word) && !usage.has(word) && !isDetail(word));
  if (wares.length === 0 || words.includes("eller")) return [oneOf(wares)];
  const contents = wares.map((name) => contentsOf({ name }));
  return contents.includes("unknown") ? ["unknown"] : contents;
}

function contentsOfRow(row: TagRow): readonly Contents[] {
  if (row.status === "skipped") return contentsOfSkipped(row);
  return row.status === "clear" ? contentsOfItem(row) : ["unknown"];
}

/** The kinds that are certainly in it. Empty when it is unsure: an unknown ware may be meat too, so it stops vego, but it does not hide the meat we know. */
export function typesIn(rows: readonly TagRow[]): readonly FoodType[] {
  const contents = rows.flatMap(contentsOfRow);
  const found = new Set<FoodType>(contents.flatMap((each) => (typeof each === "string" ? [] : each)));
  if (found.size > 0) return foodTypes.filter((type) => found.has(type));
  return contents.every((each) => each === "plain") ? ["vego"] : [];
}
