import { LoadedRecipes } from "../recipes/LoadedRecipes";
import { allRecipes } from "../recipes/saved-recipes";
import type { Week } from "../week/use-week";
import { WeekProblem } from "../week/WeekProblem";
import { weekUrl } from "../week/week-url";
import { shoppingTexts } from "./shopping.texts";
import { ShoppingItems } from "./ShoppingItems";
import { useChecked } from "./use-checked";

/** Always made from the week's recipes, so it follows when they change. */
export function ShoppingScreen({ week }: { week: Week }) {
  const { name, recipeIds, problem } = week;
  const basket = useChecked(name);
  return (
    <div className="page">
      <header className="shopping-top">
        <div>
          <h1>{shoppingTexts.title}</h1>
          <a href={weekUrl(name)}>{shoppingTexts.recipes}</a>
        </div>
        <p>{shoppingTexts.week(week)}</p>
      </header>
      <main>
        {problem && (
          <div className="content unreachable">
            <WeekProblem problem={problem} />
          </div>
        )}
        {!recipeIds && !problem && <p className="content">{shoppingTexts.loading}</p>}
        {recipeIds?.length === 0 && <p className="content">{shoppingTexts.empty(week)}</p>}
        {recipeIds && recipeIds.length > 0 && (
          <LoadedRecipes list={allRecipes}>{(recipes) => <ShoppingItems recipes={recipes.filter(({ id }) => recipeIds.includes(id))} basket={basket} />}</LoadedRecipes>
        )}
      </main>
    </div>
  );
}
