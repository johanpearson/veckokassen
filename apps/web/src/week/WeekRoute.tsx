import { useState } from "react";
import { RecipeScreen } from "../recipes/RecipeScreen";
import { ChooseScreen } from "./ChooseScreen";
import { nextWeekAfter, weekOf } from "./iso-week";
import { useWeek } from "./use-week";

interface WeekRouteProps {
  /** From the address, if it has one. */
  askedWeek: string | undefined;
  /** The list that the recipe was opened from. */
  listUrl: string;
  /** Without it, the list to choose from is shown. */
  id: string | undefined;
  isEditing: boolean;
}

/** The recipes to choose from and a recipe share the week, so that a choice in one shows at once in the other. */
export function WeekRoute({ askedWeek, listUrl, id, isEditing }: WeekRouteProps) {
  const [today] = useState(() => new Date());
  const [thisWeek, nextWeek] = [weekOf(today), nextWeekAfter(today)];
  const week = useWeek(askedWeek === nextWeek ? nextWeek : thisWeek, id);
  if (id) return <RecipeScreen key={id} id={id} isEditing={isEditing} listUrl={listUrl} week={week} />;
  return <ChooseScreen week={week} thisWeek={thisWeek} nextWeek={nextWeek} />;
}
