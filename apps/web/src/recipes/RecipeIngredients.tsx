import { forPortions, headingsIn, portionsFor } from "@veckokassen/domain";
import type { Week } from "../week/use-week";
import { weekLunchboxes } from "../week/week-lunchboxes";
import type { SavedRecipe } from "./saved-recipes";
import { measuredText } from "./measured.texts";
import { recipeTexts } from "./recipe.texts";
import "./RecipeIngredients.css";
import { useEveryRecipe } from "./use-every-recipe";
import { WeekPortions } from "./WeekPortions";

export function RecipeIngredients({ recipe, week }: { recipe: SavedRecipe; week: Week }) {
  const { plan } = week;
  // The others too, since one that was just chosen can be missing in the week.
  const lunchboxes = weekLunchboxes(week, [recipe, ...(useEveryRecipe() ?? [])]).inDish.get(recipe.id);
  const rows = recipe.ingredients;
  // Without the week's choices, the recipe's own amounts are the only ones we know.
  const needed = plan ? forPortions(recipe, portionsFor(plan, lunchboxes)) : rows;
  const areHeadings = headingsIn(rows.map(({ original }) => original));
  return (
    <section>
      <h2>{recipeTexts.ingredients}</h2>
      {plan ? <WeekPortions recipe={recipe} week={week} eaters={plan} lunchboxes={lunchboxes} /> : <p className="support">{recipeTexts.ownPortions(recipe)}</p>}
      <ul className="ingredients">
        {needed.map((row, index) => {
          if (row.status === "skipped" && areHeadings[index]) {
            return (
              <li key={index} className="ingredients-heading">
                <h3>{row.original}</h3>
              </li>
            );
          }
          const amount = row.status === "clear" ? measuredText(row) : "";
          const note = recipeTexts.note({ row: rows[index] ?? row, amount, servings: recipe.servings });
          return (
            // The same row can be written twice, and rows never move.
            <li key={index}>
              <strong>{amount}</strong>
              <div>
                {row.status === "clear" ? row.item : row.original}
                {note && <p className="support">{note}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
