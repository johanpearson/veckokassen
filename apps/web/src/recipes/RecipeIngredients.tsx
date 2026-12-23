import type { RecipeRow } from "./saved-recipes";
import { quantityText } from "./quantity.texts";
import { recipeTexts } from "./recipe.texts";

export function RecipeIngredients({ rows }: { rows: readonly RecipeRow[] }) {
  return (
    <section>
      <h2>{recipeTexts.ingredients}</h2>
      <ul className="ingredients">
        {rows.map((row, index) => {
          const note = recipeTexts.note(row);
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
