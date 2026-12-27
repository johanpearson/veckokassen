import { useState } from "react";
import { RecipeScreen } from "../recipes/RecipeScreen";
import { ShoppingScreen } from "../shopping/ShoppingScreen";
import { ChooseScreen } from "./ChooseScreen";
import { nextWeekAfter, weekOf } from "./iso-week";
import { useWeek } from "./use-week";

interface WeekRouteProps {
  /** From the address, if it has one. */
  askedWeek: string | undefined;
  /** The address of a recipe, without its id. */
  listUrl: string;
  /** Without it, the list to choose from is shown. */
  id: string | undefined;
  isEditing: boolean;
  isShopping: boolean;
}

/** The recipes to choose from, a recipe and the shopping list share the week, so that a choice in one shows at once in the other. */
export function WeekRoute({ askedWeek, listUrl, id, isEditing, isShopping }: WeekRouteProps) {
  const [today] = useState(() => new Date());
  const [thisWeek, nextWeek] = [weekOf(today), nextWeekAfter(today)];
  const week = useWeek(askedWeek === nextWeek ? nextWeek : thisWeek, isShopping ? "shopping" : id);
  if (id) return <RecipeScreen key={id} id={id} isEditing={isEditing} recipeUrl={`${listUrl}/${id}`} week={week} />;
  if (isShopping) return <ShoppingScreen week={week} thisWeek={thisWeek} nextWeek={nextWeek} />;
  return <ChooseScreen week={week} thisWeek={thisWeek} nextWeek={nextWeek} />;
}
