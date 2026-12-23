import { type IngredientDraft, whatIsMissing } from "./ingredient-draft";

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
}

export interface Left {
  readonly title: boolean;
  readonly minutes: boolean;
  readonly servings: boolean;
  /** How many rows that are not solved. */
  readonly rows: number;
  readonly everyRowSkipped: boolean;
}

/** What to fill in before the recipe can be saved. undefined when it is ready. */
export function whatIsLeft({ title, minutes, servings, ingredients }: RecipeDraft): Left | undefined {
  const left: Left = {
    title: !title.trim(),
    minutes: !/^0*[1-9]\d{0,4}$/.test(minutes.trim()),
    servings: !/^0*[1-9]\d{0,2}$/.test(servings.trim()),
    rows: ingredients.filter(whatIsMissing).length,
    everyRowSkipped: ingredients.every(({ isSkipped }) => isSkipped),
  };
  return Object.values(left).some(Boolean) ? left : undefined;
}
