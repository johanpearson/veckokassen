const mostShown = 3;

/** What the household has had more than once. By name, since a recipe that is deleted leaves nothing else. */
export function commonDishes<T extends { readonly title: string }>(dishes: readonly T[]): readonly { readonly dish: T; readonly times: number }[] {
  const byTitle = Map.groupBy(dishes, ({ title }) => title);
  return [...byTitle.values()]
    .flatMap((same) => (same[0] && same.length > 1 ? [{ dish: same[0], times: same.length }] : []))
    .sort((a, b) => b.times - a.times || a.dish.title.localeCompare(b.dish.title, "sv"))
    .slice(0, mostShown);
}
