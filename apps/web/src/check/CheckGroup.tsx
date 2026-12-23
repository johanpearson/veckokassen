import { checkTexts } from "./check.texts";
import { checkUrl } from "./check-url";
import { resultOf } from "./result";
import type { CheckedRecipe } from "./sample";

interface CheckGroupProps {
  name: string;
  recipes: readonly CheckedRecipe[];
  hint?: string | undefined;
}

export function CheckGroup({ name, recipes, hint }: CheckGroupProps) {
  const result = resultOf(recipes);
  const wrong = recipes.flatMap(({ check }) => check?.wrong ?? []);
  return (
    <section className="check-group" aria-label={name}>
      <h2>{name}</h2>
      {recipes.length === 0 ? <p>{checkTexts.none}</p> : <p>{checkTexts.done(result)}</p>}
      {result.done > 0 && <p>{checkTexts.result(result)}</p>}
      {hint && <p className="support">{hint}</p>}
      {wrong.length > 0 && (
        <>
          <h3>{checkTexts.wrongRows}</h3>
          <ul className="rows">
            {wrong.map((row, index) => (
              <li key={index}>{row}</li>
            ))}
          </ul>
        </>
      )}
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
