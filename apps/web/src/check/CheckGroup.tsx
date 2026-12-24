import { isCheckedNow } from "./check-of";
import { checkTexts } from "./check.texts";
import { checkUrl } from "./check-url";
import { CheckResult } from "./CheckResult";
import { RowList } from "./RowList";
import { rowsToCheck } from "./rows-to-check";
import type { CheckedRecipe } from "./sample";

interface CheckGroupProps {
  name: string;
  recipes: readonly CheckedRecipe[];
  hint?: string | undefined;
}

export function CheckGroup({ name, recipes, hint }: CheckGroupProps) {
  const wrong = recipes.filter(isCheckedNow).flatMap(({ check }) => check?.wrong ?? []);
  const unsure = recipes.flatMap(rowsToCheck).filter(({ interpretation }) => !interpretation);
  return (
    <section className="check-group" aria-label={name}>
      <h2>{name}</h2>
      <CheckResult recipes={recipes} />
      {recipes.some((recipe) => recipe.check && !isCheckedNow(recipe)) && <p>{checkTexts.hasChanged}</p>}
      {hint && <p className="support">{hint}</p>}
      <RowList title={checkTexts.unsureRows} rows={unsure.map(({ original }) => original)} />
      <RowList title={checkTexts.wrongRows} rows={wrong} />
      {recipes.length > 0 && <h3>{checkTexts.recipes}</h3>}
      <ul className="rows">
        {recipes.map((recipe) => (
          <li key={recipe.id} className="closed-row">
            <a className="source" href={`${checkUrl}/${recipe.id}`}>
              {recipe.title}
            </a>
            {recipe.check && <span className="support checked">{isCheckedNow(recipe) ? checkTexts.isChecked : checkTexts.checkAgain}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
