import { type FoodType, foodTypes } from "./food-types.ts";
import type { RecipeTag } from "./recipe-tags.ts";

export type CountedType = Exclude<FoodType, "annat">;
/** Those that the household chooses how often to have. */
export const countedTypes: readonly CountedType[] = foodTypes.filter((type) => type !== "annat");

/** Dinners in a week. null: any number. The database has the same limits, see supabase/migrations/20261231120000_usual_choices.sql. */
export const frequencyChoices = [0, 1, 2, 3, null] as const;
export type Frequency = (typeof frequencyChoices)[number];
export type Frequencies = Readonly<Record<CountedType, Frequency>>;

export interface TypeCount {
  readonly type: CountedType;
  readonly count: number;
  readonly wanted: number;
}

export interface Tagged {
  readonly tags: readonly RecipeTag[];
}

/** How many there are of each kind that has a chosen number. A recipe with two kinds of food counts for both. */
export const typeCounts = (recipes: readonly Tagged[], frequencies: Frequencies): readonly TypeCount[] =>
  countedTypes.flatMap((type) => {
    const wanted = frequencies[type];
    return wanted === null ? [] : [{ type, count: recipes.filter(({ tags }) => tags.includes(type)).length, wanted }];
  });

/** The kinds of food in the recipe that the household has chosen a number for. */
export const limitedTypes = ({ tags }: Tagged, frequencies: Frequencies): readonly CountedType[] => countedTypes.filter((type) => frequencies[type] !== null && tags.includes(type));
