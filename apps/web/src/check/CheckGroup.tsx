import { checkTexts } from "./check.texts";
import { checkUrl } from "./check-url";
import { CheckResult } from "./CheckResult";
import { interpretationOf } from "./interpretation";
import { RowList } from "./RowList";
import type { CheckedRecipe } from "./sample";

interface CheckGroupProps {
  name: string;
  recipes: readonly CheckedRecipe[];
  hint?: string | undefined;
}

export function CheckGroup({ name, recipes, hint }: CheckGroupProps) {
  const wrong = recipes.flatMap(({ check }) => check?.wrong ?? []);
  const rows = recipes.flatMap(({ ingredients }) => ingredients.map(({ original }) => original));
  const unsure = rows.filter((original) => !interpretationOf(original));
  return (
    <section className="check-group" aria-label={name}>
      <h2>{name}</h2>
      <CheckResult recipes={recipes} />
      {hint && <p className="support">{hint}</p>}
      <RowList title={checkTexts.unsureRows} rows={unsure} />
      <RowList title={checkTexts.wrongRows} rows={wrong} />
      {recipes.length > 0 && <h3>{checkTexts.recipes}</h3>}
      <ul className="rows">
        {recipes.map(({ id, title, check }) => (
          <li key={id} className="closed-row">
            <a className="source" href={`${checkUrl}/${id}`}>
              {title}
            </a>
            {check && <span className="support checked">{checkTexts.isChecked}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
