import { forPortions, headingsIn, portionsFor } from "@veckokassen/domain";
import type { Week } from "../week/use-week";
import type { SavedRecipe } from "./saved-recipes";
import { quantityText } from "./quantity.texts";
import { recipeTexts } from "./recipe.texts";

export function RecipeIngredients({ recipe, week }: { recipe: SavedRecipe; week: Week }) {
  const { plan } = week;
  const rows = recipe.ingredients;
  // Without the week's choices, the recipe's own amounts are the only ones we know.
  const needed = plan ? forPortions(recipe, portionsFor(plan)) : rows;
  const areHeadings = headingsIn(rows.map(({ original }) => original));
  return (
    <section>
      <h2>{recipeTexts.ingredients}</h2>
      <p className="support">{plan ? recipeTexts.portionsFor(week, plan, recipe) : recipeTexts.ownPortions(recipe)}</p>
      <ul className="ingredients">
        {needed.map((row, index) => {
          if (row.status === "skipped" && areHeadings[index]) {
            return (
              <li key={index} className="ingredients-heading">
                <h3>{row.original}</h3>
              </li>
            );
          }
          // Compared with the recipe's own amount, or every row would get a note.
          const note = recipeTexts.note(rows[index] ?? row);
          return (
            // The same row can be written twice, and rows never move.
            <li key={index}>
              <strong>{row.status === "clear" && quantityText(row)}</strong>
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
