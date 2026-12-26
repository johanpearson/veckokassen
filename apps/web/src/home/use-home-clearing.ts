import { useState } from "react";
import { type FetchedList, keepList, phoneList } from "../shopping/phone-list";
import { type ShowDishes, useClearing } from "../week/use-clearing";
import type { Week } from "../week/use-week";

const idsOf = ({ dishes = [] }: Partial<FetchedList> = {}) => dishes.map(({ id }) => id);

/** Known now, and the rest when it has been fetched. */
function keepOnly(week: string, ids: readonly string[]) {
  const saved = phoneList().lists[week];
  if (saved) keepList(week, { ...saved, items: [], dishes: (saved.dishes ?? []).filter(({ id }) => ids.includes(id)) });
}

/** Empties the week in the phone's own copy too, so that the old dishes are gone even if the network is slow. */
export function useHomeClearing({ name, list, refresh }: { readonly name: string; readonly list: FetchedList | undefined; readonly refresh: () => void }) {
  const [failure, setFailure] = useState<{ readonly problem: Week["problem"]; readonly fetchedAt: number | undefined }>();
  const show: ShowDishes = (change) => {
    // Newer than the list above, since the database has answered meanwhile.
    const saved = phoneList().lists[name];
    const { problem, recipeIds } = change({ recipeIds: idsOf(saved), dishes: [] });
    setFailure({ problem, fetchedAt: saved?.fetchedAt });
    if (!recipeIds) return;
    keepOnly(name, recipeIds);
    refresh();
  };
  const clearing = useClearing({ name, show });
  /** Says nothing about a week that was fetched later. */
  const problem = failure?.fetchedAt === list?.fetchedAt ? failure?.problem : undefined;
  return { clearing, problem };
}
