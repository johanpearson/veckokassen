import { amountIsUpToTheCook, nameOf, parseIngredient, type Unit } from "@veckokassen/domain";

const allTags = ["fisk", "vego", "kyckling", "nöt", "fläsk", "enkel", "matlåda", "långkok"] as const;
type Tag = (typeof allTags)[number];

interface Ingredient {
  readonly original: string;
  readonly status: "clear";
  readonly item: string;
  readonly amount: number | null;
  readonly unit: Unit | null;
}

/** With the names that the database uses. */
export interface StarterRecipe {
  readonly id: string;
  readonly title: string;
  readonly minutes: number;
  readonly servings: number;
  /** Not in the database yet. The suggestions for the week will need them. */
  readonly tags: readonly Tag[];
  readonly own_steps: string;
  readonly ingredients: readonly Ingredient[];
}

const layout = /^(?<number>\d+)\. (?<title>.+)\n(?<minutes>\d+) min, (?<servings>\d+) portioner: (?<tags>.+)\n\n(?<rows>(?:- .+\n)+)\n(?<steps>(?:\d+\. .+\n)+)$/u;

/** Reads one recipe in the files here. Anything it does not understand stops everything, so that it is put right before anyone sees it. */
export function readRecipe(text: string): StarterRecipe {
  const { number = "", title = "", minutes, servings, tags = "", rows = "", steps = "" } = layout.exec(`${text.trim()}\n`)?.groups ?? {};
  if (!title) throw new Error(`Not written like the others: ${text.split("\n")[0]}`);
  const misnumbered = steps.trim().split("\n").find((step, index) => !step.startsWith(`${index + 1}. `));
  if (misnumbered) throw new Error(`Wrong number: ${misnumbered}`);
  return {
    // The number is the recipe's identity: hearts and notes point to it, so never change or reuse one.
    id: `00000000-0000-4000-8000-${number.padStart(12, "0")}`,
    title,
    minutes: Number(minutes),
    servings: Number(servings),
    tags: tags.split(", ").map(readTag),
    own_steps: steps.trim(),
    ingredients: rows.trim().split("\n").map((row) => readIngredient(row.slice(2))),
  };
}

function readTag(word: string): Tag {
  const tag = allTags.find((each) => each === word);
  if (!tag) throw new Error(`Unknown tag: ${word}`);
  return tag;
}

function readIngredient(original: string): Ingredient {
  const parsed = parseIngredient(original);
  if (!parsed.confident) throw new Error(`Unsure ingredient: ${original}`);
  const item = nameOf(parsed);
  if (!parsed.quantity && !amountIsUpToTheCook({ original, item })) throw new Error(`No amount: ${original}`);
  return { original, status: "clear", item, amount: parsed.quantity?.amount ?? null, unit: parsed.quantity?.unit ?? null };
}
