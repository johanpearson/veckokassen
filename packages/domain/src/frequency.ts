import { type FoodType, foodTypes } from "./food-types.ts";
import type { RecipeTag } from "./recipe-tags.ts";

export type CountedType = Exclude<FoodType, "annat">;
/** Those that the household chooses how often to have. */
export const countedTypes: readonly CountedType[] = foodTypes.filter((type) => type !== "annat");

/** Dinners in a week. null: any number. The database has the same limits, see supabase/migrations/20261231120000_usual_choices.sql. */
export const frequencyChoices = [0, 1, 2, 3, null] as const;
export type Frequency = (typeof frequencyChoices)[number];
export type Frequencies = Readonly<Record<CountedType, Frequency>> & {
  /** Those where more than the chosen number is fine too. Means nothing for 0 and null. */
  readonly atLeast?: readonly CountedType[];
};

export interface TypeCount {
  readonly type: CountedType;
  readonly count: number;
  readonly wanted: number;
  readonly isAtLeast: boolean;
  readonly isFollowed: boolean;
}

export interface Tagged {
  readonly tags: readonly RecipeTag[];
}

/** 0 is never, also for a kind that had a least number before. */
export const isAtLeast = (type: CountedType, { [type]: wanted, atLeast = [] }: Frequencies): boolean => Boolean(wanted) && atLeast.includes(type);

/** How many there are of each kind that has a chosen number. A recipe with two kinds of food counts for both. */
export const typeCounts = (recipes: readonly Tagged[], frequencies: Frequencies): readonly TypeCount[] =>
  countedTypes.flatMap((type) => {
    const wanted = frequencies[type];
    if (wanted === null) return [];
    const count = recipes.filter(({ tags }) => tags.includes(type)).length;
    const canBeMore = isAtLeast(type, frequencies);
    return [{ type, count, wanted, isAtLeast: canBeMore, isFollowed: count === wanted || (canBeMore && count > wanted) }];
  });

/** The kinds of food in the recipe that the household has chosen a number for. */
export const limitedTypes = ({ tags }: Tagged, frequencies: Frequencies): readonly CountedType[] => countedTypes.filter((type) => frequencies[type] !== null && tags.includes(type));

/** Whether a recipe in the week can be another, so that no chosen number is followed worse. A kind that the household wants none of can go. */
export function canReplaceIn(week: readonly Tagged[], frequencies: Frequencies) {
  const counts = typeCounts(week, frequencies);
  return (from: Tagged, to: Tagged): boolean =>
    counts.every(({ type, count, wanted, isAtLeast: canBeMore }) => {
      const isAfter = to.tags.includes(type);
      return isAfter === from.tags.includes(type) || (canBeMore && isAfter) || ((canBeMore || wanted === 0) && count > wanted);
    });
}
