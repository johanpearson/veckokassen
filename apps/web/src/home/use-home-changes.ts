import { useState } from "react";
import { type FetchedList, phoneList } from "../shopping/phone-list";
import type { LatestChange } from "../design/latest-change";
import { type ShowDishes, useClearing } from "../week/use-clearing";
import type { Week } from "../week/use-week";
import { dishChanges, type Result } from "./dish-changes";
import { homeTexts } from "./home.texts";
import { dishesOf } from "./home-dishes";
import { keepDishes } from "./keep-dishes";
import { yesterdayChanges } from "./yesterday-changes";

interface HomeList {
  readonly name: string;
  readonly list: FetchedList | undefined;
  readonly refresh: () => void;
}

/** What went wrong, until the week is fetched again. */
function useProblem({ name, list }: HomeList) {
  const [failure, setFailure] = useState<{ readonly problem: Week["problem"]; readonly fetchedAt: number | undefined }>();
  const setProblem = (problem: Week["problem"]) => setFailure({ problem, fetchedAt: phoneList().lists[name]?.fetchedAt });
  return { problem: failure?.fetchedAt === list?.fetchedAt ? failure?.problem : undefined, setProblem };
}

/** Does one change at a time, and says what it was until the next one. */
function useLatestChange({ setProblem, refresh }: Pick<ReturnType<typeof useProblem>, "setProblem"> & Pick<HomeList, "refresh">) {
  const [latest, setLatest] = useState<LatestChange>();
  const [isBusy, setIsBusy] = useState(false);
  const during = async (work: () => Promise<Result>) => {
    if (isBusy) return;
    setIsBusy(true);
    setLatest({ text: homeTexts.saving, stays: true });
    const result = await work();
    setIsBusy(false);
    setLatest(typeof result === "string" ? undefined : result);
    setProblem(result === "failed" ? result : undefined);
    if (result !== "failed") refresh();
  };
  return { latest, forget: () => setLatest(undefined), during };
}

/** Changes the week in the phone's own copy too, so that Hem is right even if the network is slow. */
export function useHomeChanges(home: HomeList) {
  const { name, refresh } = home;
  const { problem, setProblem } = useProblem(home);
  const { latest, forget, during } = useLatestChange({ setProblem, refresh });
  const show: ShowDishes = (change) => {
    // Newer than the list above, since the database has answered meanwhile.
    const next = change({ recipeIds: dishesOf(phoneList().lists[name] ?? {}).map(({ id }) => id), dishes: [] });
    setProblem(next.problem);
    const { recipeIds } = next;
    if (!recipeIds) return;
    keepDishes({ week: name, change: (dishes) => dishes.filter(({ id }) => recipeIds.includes(id)), items: [], itemsFromDay: [] });
    refresh();
  };
  const clearing = useClearing({ name, show });
  const clear = () => {
    forget();
    return clearing.clear();
  };
  const closeUndo = () => {
    forget();
    clearing.closeUndo();
  };
  return { clearing: { ...clearing, clear, closeUndo }, problem, latest, ...dishChanges({ week: name, during }), ...yesterdayChanges({ week: name, during }) };
}
