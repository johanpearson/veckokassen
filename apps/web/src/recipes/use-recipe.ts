import { useCallback, useEffect, useState } from "react";
import type { Week } from "../week/use-week";
import { loadRecipe, type Recipe } from "./load-recipe";

type Shown = Recipe | "loading" | "missing" | "unreachable";

export function useRecipe(id: string, { plan, problem }: Week) {
  const [recipe, setRecipe] = useState<Shown>("loading");
  const load = useCallback(() => void loadRecipe(id).then(setRecipe), [id]);
  useEffect(load, [load]);
  // Waits for the week too, or the amounts would change while they are read.
  const isReady = typeof recipe === "string" || plan || problem;
  return { recipe: isReady ? recipe : "loading", setRecipe, load } as const;
}
