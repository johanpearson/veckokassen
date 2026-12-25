import { contentsIn } from "./allergens-in.ts";
import type { Allergy } from "./allergy-wares.ts";
import type { TagRow } from "./food-types.ts";
import { hasWare } from "./has-ware.ts";
import { headingsIn } from "./headings.ts";
import { wordsIn } from "./words-in.ts";

/** What nobody in the household wants on the plate. */
export interface Exclusions {
  readonly allergies: readonly Allergy[];
  /** Wares in the household's own words. */
  readonly dislikes: readonly string[];
}

export interface Exclusion {
  /** "unsure": the app cannot tell, so it counts as there. Only for allergies. */
  readonly reason: "allergy" | "unsure" | "dislike";
  /** The allergy, or the ware that somebody dislikes. */
  readonly name: string;
  /** The row, as written in the recipe. undefined when it is the source that says so. */
  readonly original: string | undefined;
}

export interface RecipeContents {
  readonly ingredients: readonly TagRow[];
  /** What the source itself says. It can be wrong, so nothing is safe because it is missing here. */
  readonly statedAllergies: readonly Allergy[];
}

/** What the household reads about, and what the app has understood. They can differ, since a row can be changed by hand. */
const textsOf = (row: TagRow) => (row.status === "clear" ? [row.original, row.item] : [row.original]);

function allergyReason(row: TagRow, allergy: Allergy): "allergy" | "unsure" | undefined {
  const reasons = textsOf(row).flatMap((text) => contentsIn(wordsIn(text))).map((contents) => contents.get(allergy));
  if (reasons.includes("allergy")) return "allergy";
  return row.status === "unsure" || reasons.includes("unsure") ? "unsure" : undefined;
}

function exclusionsIn(row: TagRow, { allergies, dislikes }: Exclusions): readonly Exclusion[] {
  const { original } = row;
  return [
    ...allergies.flatMap((name) => {
      const reason = allergyReason(row, name);
      return reason ? [{ reason, name, original }] : [];
    }),
    ...dislikes.filter((name) => textsOf(row).some((text) => hasWare({ text, ware: name }))).map((name) => ({ reason: "dislike" as const, name, original })),
  ];
}

/** Why the recipe is left out, with an allergy that is certain first. undefined when it can be chosen. */
export function exclusionOf({ ingredients: rows, statedAllergies }: RecipeContents, exclusions: Exclusions): Exclusion | undefined {
  const areHeadings = headingsIn(rows.map(({ original }) => original));
  // "Sås:" is made of the rows below it, so it says nothing more. "Jordnötssås:" does.
  const isOnlyHeading = (row: TagRow, index: number, { reason }: Exclusion) => reason === "unsure" && row.status === "skipped" && areHeadings[index];
  const stated = exclusions.allergies.filter((name) => statedAllergies.includes(name)).map((name) => ({ reason: "allergy" as const, name, original: undefined }));
  const found = [...rows.flatMap((row, index) => exclusionsIn(row, exclusions).filter((each) => !isOnlyHeading(row, index, each))), ...stated];
  return (["allergy", "unsure", "dislike"] as const).map((reason) => found.find((each) => each.reason === reason)).find(Boolean);
}
