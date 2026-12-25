import { hasFoodType, type RecipeTag, type TagRow } from "@veckokassen/domain";
import { type IngredientDraft, whatIsMissing } from "./ingredient-draft";
import { tagsOf } from "./tags-of";

/** A recipe while it is being corrected. The texts are what the fields show. */
export interface RecipeDraft {
  readonly title: string;
  readonly minutes: string;
  readonly servings: string;
  readonly ingredients: readonly IngredientDraft[];
  /** Only for the household's own recipes, like newRow. */
  readonly steps: string;
  /** An ingredient that is being written. */
  readonly newRow: string;
  /** null until somebody chooses. Then the app suggests from the ingredients. */
  readonly tags: readonly RecipeTag[] | null;
}

export interface Left {
  readonly title: boolean;
  readonly minutes: boolean;
  readonly servings: boolean;
  /** How many rows that are not solved. */
  readonly rows: number;
  readonly everyRowSkipped: boolean;
  readonly foodType: boolean;
}

const tagRow = ({ original, isSkipped, item }: IngredientDraft): TagRow => {
  if (isSkipped) return { status: "skipped", original };
  return item.trim() ? { status: "clear", original, item: item.trim() } : { status: "unsure", original };
};

/** The chosen tags, or what the app suggests for what is written so far. */
export const tagsIn = ({ tags, minutes, ingredients }: RecipeDraft) => tagsOf({ tags, minutes: Number(minutes), ingredients: ingredients.map(tagRow) });

/** What to fill in before the recipe can be saved. undefined when it is ready. */
export function whatIsLeft(draft: RecipeDraft): Left | undefined {
  const { title, minutes, servings, ingredients } = draft;
  const rows = ingredients.filter(whatIsMissing).length;
  const everyRowSkipped = ingredients.every(({ isSkipped }) => isSkipped);
  const left: Left = {
    title: !title.trim(),
    minutes: !/^0*[1-9]\d{0,4}$/.test(minutes.trim()),
    servings: !/^0*[1-9]\d{0,2}$/.test(servings.trim()),
    rows,
    everyRowSkipped,
    // Asked for last, since the rows can answer it.
    foodType: rows === 0 && !everyRowSkipped && !hasFoodType(tagsIn(draft)),
  };
  return Object.values(left).some(Boolean) ? left : undefined;
}
