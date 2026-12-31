import { hasWare } from "./has-ware.ts";
import { type Product, productFor } from "./products.ts";

/** Wares that a dish can have in place of each other, under the name to the right. */
const sameKind: ReadonlyMap<string, string> = new Map([
  ...["vispgrädde", "matlagningsgrädde", "matgrädde"].map((name) => [name, "grädde"] as const),
  ...["babyspenat", "färsk babyspenat", "färsk spenat", "bladspenat"].map((name) => [name, "spenat"] as const),
  ...["nötfärs", "blandfärs"].map((name) => [name, "köttfärs"] as const),
  ["purjo", "purjolök"],
  ["squash", "zucchini"],
]);

/** "torkad svamp" cannot be changed for fresh ones, and "vegansk grädde" is no cream. */
const otherForm = /mal(?:d|en|et|da)(?!\p{L})|torkad|vegansk|vegetarisk|fryst|frusen|frusna|syltad|inlagd|picklad|rostad|krossad|passerad|kondenserad|rökt|gravad/gu;
const formOf = ({ name }: Product) => String(name.match(otherForm)?.toSorted() ?? "");

const kindOf = (name: string): Product => {
  const kind = sameKind.get(name) ?? name;
  return productFor(kind) ?? { name: kind, group: "other" };
};

/** "mango chutney" has mango, but it is chutney. */
const isLast = ({ name }: Product, ware: Product) => {
  const words = name.replace(/ (?:med|utan) .*/u, "").split(" ");
  return hasWare({ text: words.slice(-ware.name.split(" ").length).join(" "), ware: ware.name });
};

/** "krossade tomater" on another shelf are not tomatoes. A name that the shop groups do not have can be on any shelf with fresh wares. */
const canBeOnSameShelf = (one: Product, other: Product) => one.group === other.group || ([one, other].some(({ group }) => group === "other") && [one, other].every(({ group }) => group !== "pantry"));

/** Whether a row with the item uses the ware. "gul lök" is lök, and lök can be gul lök. */
export function isUsedBy({ ware, item }: { readonly ware: string; readonly item: string }): boolean {
  const wanted = kindOf(ware);
  return item
    .toLowerCase()
    .split(/ eller | och /u)
    .map(kindOf)
    .some((each) => canBeOnSameShelf(each, wanted) && formOf(each) === formOf(wanted) && (isLast(each, wanted) || isLast(wanted, each)));
}
