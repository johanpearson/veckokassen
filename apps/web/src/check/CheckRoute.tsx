import { useEffect, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { Page } from "../design/Page";
import { goTo } from "../navigation/navigation";
import { isCheckedNow } from "./check-of";
import { checkTexts } from "./check.texts";
import { checkUrl } from "./check-url";
import { loadCheckedRecipes } from "./load-checked-recipes";
import { CheckRecipeScreen } from "./CheckRecipeScreen";
import { CheckScreen } from "./CheckScreen";
import { type Check, type CheckedRecipe, sampleOf } from "./sample";

/** Johan's review of how the rows are read. Remove it and the link on the start page when he has approved. */
export function CheckRoute({ id }: { id: string | undefined }) {
  const [recipes, setRecipes] = useState<CheckedRecipe[] | "loading" | "unreachable">("loading");
  useEffect(() => void loadCheckedRecipes().then(setRecipes), []);

  if (typeof recipes === "string") {
    return (
      <Page title={checkTexts.title}>
        <output>{checkTexts[recipes]}</output>
        {recipes === "unreachable" && <RetryButton className="text-button" />}
      </Page>
    );
  }
  const sample = sampleOf(recipes);
  if (!id) return <CheckScreen sample={sample} />;
  const inOrder = [...sample.imported, ...sample.starter];
  const recipe = inOrder.find((other) => other.id === id);
  if (!recipe) {
    return (
      <Page title={checkTexts.title} link={<a href={checkUrl}>{checkTexts.back}</a>}>
        <p>{checkTexts.missing}</p>
      </Page>
    );
  }
  const showNext = (check: Check) => {
    setRecipes(recipes.map((other) => (other === recipe ? { ...recipe, check } : other)));
    const next = inOrder.find((other) => other !== recipe && !isCheckedNow(other));
    goTo(next ? { path: `${checkUrl}/${next.id}`, isReplacing: true } : { path: checkUrl });
  };
  return <CheckRecipeScreen key={id} recipe={recipe} onSaved={showNext} />;
}
