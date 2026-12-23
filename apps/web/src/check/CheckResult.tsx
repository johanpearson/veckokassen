import { checkTexts } from "./check.texts";
import { resultOf } from "./result";
import type { CheckedRecipe } from "./sample";

export function CheckResult({ recipes }: { recipes: readonly CheckedRecipe[] }) {
  if (recipes.length === 0) return <p>{checkTexts.none}</p>;
  const result = resultOf(recipes);
  return (
    <>
      <p>{checkTexts.done(result)}</p>
      {result.done > 0 && <p>{checkTexts.result(result)}</p>}
      {result.done === result.recipes && <p>{checkTexts.verdict(result)}</p>}
    </>
  );
}
