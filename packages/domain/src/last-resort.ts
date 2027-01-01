/** The weeks that the suggestions remember. 1 is last week. */
export const rememberedWeeks = [1, 2, 3, 4] as const;
/** How long ago the household had a recipe. */
export type WeeksAgo = (typeof rememberedWeeks)[number];

/** Recipes that a week should have as few of as possible: the reserve, and those that the household had lately. */
export type LastResort = "reserve" | WeeksAgo;
export const lastResorts: readonly LastResort[] = ["reserve", ...rememberedWeeks];

export interface MaybeLastResort {
  /** Only for when the others are too few: from the starter pack, and nobody in the household has given it a heart. */
  readonly isReserve: boolean;
  /** The latest week that had it. undefined when it was long ago, or never. */
  readonly weeksAgo: WeeksAgo | undefined;
}

export const lastResortsOf = ({ isReserve, weeksAgo }: MaybeLastResort): readonly LastResort[] => [...(isReserve ? ["reserve" as const] : []), ...(weeksAgo ? [weeksAgo] : [])];

/** How many of each kind the week has, for other weeks to have as many. */
export const resortsIn = (week: readonly MaybeLastResort[]): Readonly<Partial<Record<LastResort, number>>> =>
  Object.fromEntries(lastResorts.map((kind) => [kind, week.filter((recipe) => lastResortsOf(recipe).includes(kind)).length]));
